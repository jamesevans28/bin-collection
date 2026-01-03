import {
  docClient,
  TABLES,
  getStreetSide,
  generateId,
  parseHouseNumber,
  createStreetKey,
  createRangeKey,
  QueryCommand,
  PutCommand,
  GetCommand,
  ScanCommand,
  UpdateCommand,
} from "../database.js";
import type {
  StreetCollectionData,
  StreetSide,
  BinType,
  CollectionDay,
  SubmitStreetDataRequest,
  SubmitStreetDataResponse,
  AddressInferenceDetails,
} from "../../shared/types.js";

const NEIGHBOR_DISTANCE_LIMIT = 10;

interface StreetCollectionItem {
  id: string;
  pk: string; // streetKey: streetName#suburb#postcode
  sk: string; // rangeKey: side#rangeStart#rangeEnd
  streetName: string;
  suburb: string;
  postcode: string;
  state: string;
  council?: string;
  streetSide: StreetSide;
  numberRangeStart?: number;
  numberRangeEnd?: number;
  collectionDay: CollectionDay;
  week1Bins: BinType[];
  week2Bins: BinType[];
  week3Bins?: BinType[];
  week4Bins?: BinType[];
  verificationCount: number;
  lastVerifiedAt: string;
  submittedBy?: string;
  createdAt: string;
  updatedAt: string;
  // GSI for suburb searches
  gsi1pk?: string; // suburb#state
  gsi1sk?: string; // streetName
}

/**
 * Find collection data for a specific street and house number
 * Intelligently matches based on:
 * 1. Street name and suburb
 * 2. Odd/even side of street
 * 3. Number range (for long streets with multiple zones)
 */
export async function findStreetCollection(
  streetName: string,
  suburb: string,
  houseNumber: string
): Promise<StreetCollectionData | null> {
  const side = getStreetSide(houseNumber);
  const houseNum = parseHouseNumber(houseNumber);

  // Query using the street key partition
  // We need to scan all range keys and filter for matching side and number range
  try {
    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLES.STREET_COLLECTIONS,
        FilterExpression:
          "#streetName = :streetName AND #suburb = :suburb AND (#streetSide = :side OR #streetSide = :all)",
        ExpressionAttributeNames: {
          "#streetName": "streetName",
          "#suburb": "suburb",
          "#streetSide": "streetSide",
        },
        ExpressionAttributeValues: {
          ":streetName": streetName.toLowerCase(),
          ":suburb": suburb.toLowerCase(),
          ":side": side,
          ":all": "all",
        },
      })
    );

    if (!result.Items || result.Items.length === 0) {
      return null;
    }

    // Filter by number range and sort by specificity
    const matchingItems = result.Items.filter((item) => {
      const start = item.numberRangeStart ?? 0;
      const end = item.numberRangeEnd ?? 999999;
      return houseNum >= start && houseNum <= end;
    }).sort((a, b) => {
      // Prefer exact side match over 'all'
      if (a.streetSide === side && b.streetSide !== side) return -1;
      if (b.streetSide === side && a.streetSide !== side) return 1;
      // Prefer entries with number ranges (more specific)
      const aHasRange = a.numberRangeStart != null;
      const bHasRange = b.numberRangeStart != null;
      if (aHasRange && !bHasRange) return -1;
      if (bHasRange && !aHasRange) return 1;
      // Prefer higher verification count
      return (b.verificationCount || 0) - (a.verificationCount || 0);
    });

    if (matchingItems.length === 0) {
      return null;
    }

    return mapItemToStreetCollection(matchingItems[0] as StreetCollectionItem);
  } catch (error) {
    console.error("Error finding street collection:", error);
    return null;
  }
}

interface NeighborCandidate {
  collection: StreetCollectionData;
  distance: number;
}

function createScheduleSignature(collection: StreetCollectionData): string {
  const week3 = collection.week3Bins?.length ? collection.week3Bins : collection.week1Bins;
  const week4 = collection.week4Bins?.length ? collection.week4Bins : collection.week2Bins;
  return [
    collection.collectionDay,
    collection.week1Bins.join(","),
    collection.week2Bins.join(","),
    week3.join(","),
    week4.join(","),
  ].join("|");
}

function formatRangeLabel(collection: StreetCollectionData): string {
  const start = collection.numberRangeStart;
  const end = collection.numberRangeEnd;

  if (start != null && end != null) {
    if (start === end) return `${start}`;
    return `${start}-${end}`;
  }

  if (start != null) {
    return `${start}+`;
  }

  return `${collection.streetSide} side`;
}

function formatSupportList(values: string[]): string {
  if (values.length === 0) return "nearby addresses";
  if (values.length === 1) return values[0];
  const last = values[values.length - 1];
  const rest = values.slice(0, -1);
  return `${rest.join(", ")} and ${last}`;
}

function calculateDistanceToRange(collection: StreetCollectionData, target: number): number {
  const start = collection.numberRangeStart;
  const end = collection.numberRangeEnd ?? collection.numberRangeStart;

  if (start == null || end == null) {
    return Number.POSITIVE_INFINITY;
  }

  if (target >= start && target <= end) {
    return 0;
  }

  if (target < start) {
    return start - target;
  }

  return target - end;
}

function isCandidateWithinLimit(candidate: NeighborCandidate): boolean {
  return candidate.distance <= NEIGHBOR_DISTANCE_LIMIT;
}

function uniqueValues(values: string[]): string[] {
  return Array.from(new Set(values));
}

export async function inferCollectionFromNeighbors(
  streetName: string,
  suburb: string,
  houseNumber: string
): Promise<{
  collectionData: StreetCollectionData | null;
  inference: AddressInferenceDetails | null;
  needsConfirmation: boolean;
}> {
  const numericHouseNumber = parseHouseNumber(houseNumber);
  if (!numericHouseNumber) {
    return { collectionData: null, inference: null, needsConfirmation: false };
  }

  const side = getStreetSide(houseNumber);
  const allCollections = await findStreetCollectionsByStreet(streetName, suburb);

  if (allCollections.length === 0) {
    return { collectionData: null, inference: null, needsConfirmation: false };
  }

  const neighbors: NeighborCandidate[] = allCollections
    .filter((collection) => collection.streetSide === side || collection.streetSide === "all")
    .map((collection) => ({
      collection,
      distance: calculateDistanceToRange(collection, numericHouseNumber),
    }))
    .filter(
      (candidate) => Number.isFinite(candidate.distance) && isCandidateWithinLimit(candidate)
    );

  const confirmedNeighbors = neighbors.filter((candidate) => candidate.collection.isVerified);

  if (confirmedNeighbors.length === 0) {
    return { collectionData: null, inference: null, needsConfirmation: false };
  }

  if (confirmedNeighbors.length >= 2) {
    const signatures = uniqueValues(
      confirmedNeighbors.map((candidate) => createScheduleSignature(candidate.collection))
    );

    if (signatures.length === 1) {
      const supportingAddresses = uniqueValues(
        confirmedNeighbors.map((candidate) => formatRangeLabel(candidate.collection))
      );

      const message = `Schedule confirmed based on neighbors at ${formatSupportList(
        supportingAddresses
      )} sharing the same collection pattern.`;

      return {
        collectionData: confirmedNeighbors[0].collection,
        inference: {
          type: "auto-confirmed",
          confidence: "high",
          message,
          supportingAddresses,
        },
        needsConfirmation: false,
      };
    }
  }

  if (confirmedNeighbors.length === 1) {
    const neighbor = confirmedNeighbors[0];
    const supportingAddresses = [formatRangeLabel(neighbor.collection)];
    const message = `Likely matches neighbor at ${formatSupportList(
      supportingAddresses
    )} on the same side. Please confirm.`;

    return {
      collectionData: neighbor.collection,
      inference: {
        type: "neighbor-suggestion",
        confidence: "low",
        message,
        supportingAddresses,
      },
      needsConfirmation: true,
    };
  }

  return { collectionData: null, inference: null, needsConfirmation: false };
}

/**
 * Find all collections for a street (for fuzzy matching)
 * Returns all data for a street regardless of house number
 */
export async function findStreetCollectionsByStreet(
  streetName: string,
  suburb: string
): Promise<StreetCollectionData[]> {
  try {
    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLES.STREET_COLLECTIONS,
        FilterExpression: "#streetName = :streetName AND #suburb = :suburb",
        ExpressionAttributeNames: {
          "#streetName": "streetName",
          "#suburb": "suburb",
        },
        ExpressionAttributeValues: {
          ":streetName": streetName.toLowerCase(),
          ":suburb": suburb.toLowerCase(),
        },
      })
    );

    if (!result.Items || result.Items.length === 0) {
      return [];
    }

    return result.Items.map((item) => mapItemToStreetCollection(item as StreetCollectionItem));
  } catch (error) {
    console.error("Error finding street collections:", error);
    return [];
  }
}

/**
 * Search for street collections by partial street name
 * Returns unique street/suburb combinations for autocomplete
 */
export async function searchStreetCollections(
  query: string,
  limit: number = 10
): Promise<{ streetName: string; suburb: string; postcode: string; state: string }[]> {
  try {
    const lowerQuery = query.toLowerCase();

    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLES.STREET_COLLECTIONS,
        FilterExpression: "contains(#streetName, :query) OR contains(#suburb, :query)",
        ExpressionAttributeNames: {
          "#streetName": "streetName",
          "#suburb": "suburb",
        },
        ExpressionAttributeValues: {
          ":query": lowerQuery,
        },
        Limit: limit * 3, // Get more to account for deduplication
      })
    );

    if (!result.Items || result.Items.length === 0) {
      return [];
    }

    // Deduplicate by street/suburb
    const seen = new Set<string>();
    const unique: { streetName: string; suburb: string; postcode: string; state: string }[] = [];

    for (const item of result.Items) {
      const key = `${item.streetName}#${item.suburb}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push({
          streetName: item.streetName,
          suburb: item.suburb,
          postcode: item.postcode,
          state: item.state || "VIC",
        });
        if (unique.length >= limit) break;
      }
    }

    // Sort by relevance (starts with query first)
    return unique.sort((a, b) => {
      const aStarts = a.streetName.toLowerCase().startsWith(lowerQuery);
      const bStarts = b.streetName.toLowerCase().startsWith(lowerQuery);
      if (aStarts && !bStarts) return -1;
      if (bStarts && !aStarts) return 1;
      return a.streetName.localeCompare(b.streetName);
    });
  } catch (error) {
    console.error("Error searching street collections:", error);
    return [];
  }
}

/**
 * Get all street collections for a suburb
 */
export async function getSuburbCollections(suburb: string): Promise<StreetCollectionData[]> {
  try {
    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLES.STREET_COLLECTIONS,
        FilterExpression: "#suburb = :suburb",
        ExpressionAttributeNames: {
          "#suburb": "suburb",
        },
        ExpressionAttributeValues: {
          ":suburb": suburb.toLowerCase(),
        },
      })
    );

    if (!result.Items || result.Items.length === 0) {
      return [];
    }

    return result.Items.map((item) => mapItemToStreetCollection(item as StreetCollectionItem)).sort(
      (a, b) => {
        const streetCompare = a.streetName.localeCompare(b.streetName);
        if (streetCompare !== 0) return streetCompare;
        const sideCompare = a.streetSide.localeCompare(b.streetSide);
        if (sideCompare !== 0) return sideCompare;
        return (a.numberRangeStart || 0) - (b.numberRangeStart || 0);
      }
    );
  } catch (error) {
    console.error("Error getting suburb collections:", error);
    return [];
  }
}

/**
 * Submit new street collection data (crowdsourced)
 */
export async function submitStreetData(
  data: SubmitStreetDataRequest
): Promise<SubmitStreetDataResponse> {
  const side = getStreetSide(data.streetNumber);
  const numericHouseNumber = parseHouseNumber(data.streetNumber);
  const now = new Date().toISOString();

  // Check if this street/side already exists
  try {
    const existingResult = await docClient.send(
      new ScanCommand({
        TableName: TABLES.STREET_COLLECTIONS,
        FilterExpression:
          "#streetName = :streetName AND #suburb = :suburb AND #postcode = :postcode AND #streetSide = :side",
        ExpressionAttributeNames: {
          "#streetName": "streetName",
          "#suburb": "suburb",
          "#postcode": "postcode",
          "#streetSide": "streetSide",
        },
        ExpressionAttributeValues: {
          ":streetName": data.streetName.toLowerCase(),
          ":suburb": data.suburb.toLowerCase(),
          ":postcode": data.postcode,
          ":side": side,
        },
        Limit: 1,
      })
    );

    if (existingResult.Items && existingResult.Items.length > 0) {
      const existing = existingResult.Items[0];

      const updateFragments = [
        "verificationCount = verificationCount + :one",
        "lastVerifiedAt = :now",
        "updatedAt = :now",
      ];

      const expressionAttributeValues: Record<string, unknown> = {
        ":one": 1,
        ":now": now,
      };

      if (numericHouseNumber) {
        const needsRangeStartUpdate =
          existing.numberRangeStart == null || numericHouseNumber < existing.numberRangeStart;
        const needsRangeEndUpdate =
          existing.numberRangeEnd == null || numericHouseNumber > existing.numberRangeEnd;

        if (needsRangeStartUpdate) {
          updateFragments.push("numberRangeStart = :rangeStart");
          expressionAttributeValues[":rangeStart"] = numericHouseNumber;
        }

        if (needsRangeEndUpdate) {
          updateFragments.push("numberRangeEnd = :rangeEnd");
          expressionAttributeValues[":rangeEnd"] = numericHouseNumber;
        }
      }

      await docClient.send(
        new UpdateCommand({
          TableName: TABLES.STREET_COLLECTIONS,
          Key: { id: existing.id },
          UpdateExpression: `SET ${updateFragments.join(", ")}`,
          ExpressionAttributeValues: expressionAttributeValues,
        })
      );

      // Log the verification
      await docClient.send(
        new PutCommand({
          TableName: TABLES.VERIFICATIONS,
          Item: {
            id: generateId(),
            streetCollectionId: existing.id,
            verifiedAt: now,
            userIdentifier: data.userIdentifier || null,
            isCorrect: true,
          },
        })
      );

      return {
        success: true,
        streetCollectionId: existing.id,
        isNewEntry: false,
        message: "Thanks! Your verification helps confirm this data is correct.",
      };
    }

    // Create new entry
    const id = generateId();
    const streetKey = createStreetKey(data.streetName, data.suburb, data.postcode);
    const rangeKey = createRangeKey(side, numericHouseNumber, numericHouseNumber);

    const newItem: StreetCollectionItem = {
      id,
      pk: streetKey,
      sk: rangeKey,
      streetName: data.streetName.toLowerCase(),
      suburb: data.suburb.toLowerCase(),
      postcode: data.postcode,
      state: data.state || "VIC",
      streetSide: side,
      numberRangeStart: numericHouseNumber,
      numberRangeEnd: numericHouseNumber,
      collectionDay: data.collectionDay,
      week1Bins: data.week1Bins,
      week2Bins: data.week2Bins,
      week3Bins: data.week3Bins,
      week4Bins: data.week4Bins,
      verificationCount: 1,
      lastVerifiedAt: now,
      submittedBy: data.userIdentifier,
      createdAt: now,
      updatedAt: now,
      gsi1pk: `${data.suburb.toLowerCase()}#${data.state || "VIC"}`,
      gsi1sk: data.streetName.toLowerCase(),
    };

    await docClient.send(
      new PutCommand({
        TableName: TABLES.STREET_COLLECTIONS,
        Item: newItem,
      })
    );

    return {
      success: true,
      streetCollectionId: id,
      isNewEntry: true,
      message: "Thanks for adding your street! This helps your neighbors too.",
    };
  } catch (error) {
    console.error("Error submitting street data:", error);
    return {
      success: false,
      error: "Failed to submit street data. Please try again.",
    };
  }
}

/**
 * Report incorrect data and suggest correction
 */
export async function reportIncorrectData(
  streetCollectionId: string,
  suggestedCorrection: Partial<SubmitStreetDataRequest>,
  userIdentifier?: string
): Promise<boolean> {
  try {
    await docClient.send(
      new PutCommand({
        TableName: TABLES.VERIFICATIONS,
        Item: {
          id: generateId(),
          streetCollectionId,
          verifiedAt: new Date().toISOString(),
          userIdentifier: userIdentifier || null,
          isCorrect: false,
          suggestedCorrection,
        },
      })
    );
    return true;
  } catch (error) {
    console.error("Error reporting incorrect data:", error);
    return false;
  }
}

/**
 * Get collection data by ID
 */
export async function getStreetCollectionById(id: string): Promise<StreetCollectionData | null> {
  try {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLES.STREET_COLLECTIONS,
        Key: { id },
      })
    );

    if (!result.Item) return null;

    return mapItemToStreetCollection(result.Item as StreetCollectionItem);
  } catch (error) {
    console.error("Error getting street collection by ID:", error);
    return null;
  }
}

/**
 * Get statistics about data coverage
 */
export async function getDataStats(): Promise<{
  totalStreets: number;
  totalSuburbs: number;
  totalVerifications: number;
}> {
  try {
    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLES.STREET_COLLECTIONS,
        ProjectionExpression: "streetName, suburb, verificationCount",
      })
    );

    const items = result.Items || [];
    const streets = new Set(items.map((i) => `${i.streetName}#${i.suburb}`));
    const suburbs = new Set(items.map((i) => i.suburb));
    const totalVerifications = items.reduce((sum, i) => sum + (i.verificationCount || 0), 0);

    return {
      totalStreets: streets.size,
      totalSuburbs: suburbs.size,
      totalVerifications,
    };
  } catch (error) {
    console.error("Error getting data stats:", error);
    return {
      totalStreets: 0,
      totalSuburbs: 0,
      totalVerifications: 0,
    };
  }
}

function mapItemToStreetCollection(item: StreetCollectionItem): StreetCollectionData {
  // Ensure week bins default to 2-week rotation if not set
  const week1Bins = item.week1Bins || [];
  const week2Bins = item.week2Bins || [];
  const week3Bins = item.week3Bins || week1Bins;
  const week4Bins = item.week4Bins || week2Bins;
  const verificationCount = item.verificationCount || 1;

  return {
    id: item.id,
    streetName: item.streetName,
    suburb: item.suburb,
    postcode: item.postcode,
    state: item.state,
    council: item.council,
    streetSide: item.streetSide,
    numberRangeStart: item.numberRangeStart,
    numberRangeEnd: item.numberRangeEnd,
    collectionDay: item.collectionDay,
    week1Bins,
    week2Bins,
    week3Bins,
    week4Bins,
    verificationCount,
    lastVerifiedAt: item.lastVerifiedAt,
    isVerified: verificationCount >= 2,
  };
}
