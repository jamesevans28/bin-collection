import { Router } from "express";
import { searchAddresses } from "../services/geocoding.js";
import {
  findStreetCollection,
  findStreetCollectionsByStreet,
  searchStreetCollections,
  submitStreetData,
  getStreetCollectionById,
  getDataStats,
  reportIncorrectData,
  inferCollectionFromNeighbors,
} from "../services/streetCollection.js";
import type { SubmitStreetDataRequest, AddressInferenceDetails } from "../../shared/types.js";

export const addressRouter = Router();

/**
 * Search for addresses using Nominatim (OpenStreetMap)
 * GET /api/address/search?q=123+Main+Street
 *
 * Returns addresses with collection data status and fuzzy matches
 */
addressRouter.get("/search", async (req, res) => {
  try {
    const query = (req.query.q as string)?.trim();

    if (!query || query.length < 3) {
      return res.json({
        success: false,
        addresses: [],
        error: "Please enter at least 3 characters to search",
      });
    }

    // Search using Nominatim (free OpenStreetMap geocoding)
    const geocodedAddresses = await searchAddresses(query);

    // For each geocoded result, check if we have collection data
    const addressesWithCollection = await Promise.all(
      geocodedAddresses.map(async (addr) => {
        let collectionData = null;
        let fuzzyMatches: Awaited<ReturnType<typeof findStreetCollectionsByStreet>> = [];
        let needsConfirmation = false;
        let collectionSource: "direct" | "inference" | undefined;
        let inferenceDetails: AddressInferenceDetails | null = null;

        if (addr.streetNumber) {
          // Try exact match first
          collectionData = await findStreetCollection(
            addr.streetName,
            addr.suburb,
            addr.streetNumber
          );
          if (collectionData) {
            collectionSource = "direct";
            needsConfirmation = !collectionData.isVerified;
          }

          // If no exact match, try fuzzy match (same street, different number)
          if (!collectionData) {
            const inferenceResult = await inferCollectionFromNeighbors(
              addr.streetName,
              addr.suburb,
              addr.streetNumber
            );

            if (inferenceResult.collectionData && inferenceResult.inference) {
              collectionData = inferenceResult.collectionData;
              inferenceDetails = inferenceResult.inference;
              needsConfirmation = inferenceResult.needsConfirmation;
              collectionSource = "inference";
            }
          }

          if (!collectionData) {
            fuzzyMatches = await findStreetCollectionsByStreet(addr.streetName, addr.suburb);
            if (fuzzyMatches.length > 0) {
              collectionData = fuzzyMatches[0];
              needsConfirmation = true;
              collectionSource = "inference";
            }
          }
        }

        return {
          ...addr,
          hasCollectionData: !!collectionData,
          collectionData,
          needsConfirmation, // If true, user should confirm this data applies to their address
          fuzzyMatchCount: fuzzyMatches.length,
          collectionSource,
          inferenceType: inferenceDetails?.type,
          inferenceMessage: inferenceDetails?.message,
          inferenceSupportingAddresses: inferenceDetails?.supportingAddresses,
          inferenceConfidence: inferenceDetails?.confidence,
        };
      })
    );

    // Sort: addresses with data first, then those with fuzzy matches, then those without
    const getPriority = (result: (typeof addressesWithCollection)[number]): number => {
      if (result.collectionSource === "direct" && !result.needsConfirmation) return 0;
      if (result.collectionSource === "inference" && result.inferenceType === "auto-confirmed")
        return 1;
      if (result.collectionSource === "direct" && result.needsConfirmation) return 2;
      if (result.collectionSource === "inference" && result.inferenceType === "neighbor-suggestion")
        return 3;
      if (result.hasCollectionData) return 4;
      return 5;
    };

    addressesWithCollection.sort((a, b) => getPriority(a) - getPriority(b));

    return res.json({
      success: true,
      addresses: addressesWithCollection,
      message:
        addressesWithCollection.length === 0
          ? "No addresses found. You can add your collection schedule manually."
          : undefined,
    });
  } catch (error) {
    console.error("Address search error:", error);
    return res.status(500).json({
      success: false,
      addresses: [],
      error: "Failed to search addresses",
    });
  }
});

/**
 * Look up collection data for a specific address
 * POST /api/address/lookup
 */
addressRouter.post("/lookup", async (req, res) => {
  try {
    const { streetNumber, streetName, suburb } = req.body;

    if (!streetName || !suburb) {
      return res.status(400).json({
        success: false,
        error: "Street name and suburb are required",
      });
    }

    // Look up collection data
    const collectionData = await findStreetCollection(streetName, suburb, streetNumber || "1");

    if (collectionData) {
      return res.json({
        success: true,
        found: true,
        collectionData,
        needsConfirmation: !collectionData.isVerified,
      });
    }

    if (streetNumber) {
      const inferenceResult = await inferCollectionFromNeighbors(streetName, suburb, streetNumber);
      if (inferenceResult.collectionData && inferenceResult.inference) {
        return res.json({
          success: true,
          found: !inferenceResult.needsConfirmation,
          collectionData: inferenceResult.collectionData,
          needsConfirmation: inferenceResult.needsConfirmation,
          inference: inferenceResult.inference,
          message: inferenceResult.inference.message,
        });
      }
    }

    // Try fuzzy matching
    const fuzzyMatches = await findStreetCollectionsByStreet(streetName, suburb);

    if (fuzzyMatches.length > 0) {
      return res.json({
        success: true,
        found: false,
        fuzzyMatches,
        message:
          "No exact match found, but we have data for this street. Please confirm if this schedule applies to your address.",
      });
    }

    // Not found - user needs to submit data
    return res.json({
      success: true,
      found: false,
      message:
        "No collection data found for this street. Be the first to add your collection schedule!",
    });
  } catch (error) {
    console.error("Address lookup error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to lookup address",
    });
  }
});

/**
 * Submit new street collection data (crowdsourced)
 * POST /api/address/submit
 */
addressRouter.post("/submit", async (req, res) => {
  try {
    const data: SubmitStreetDataRequest = req.body;

    // Validate required fields
    if (!data.streetNumber || !data.streetName || !data.suburb || !data.postcode) {
      return res.status(400).json({
        success: false,
        error: "Street number, name, suburb, and postcode are required",
      });
    }

    if (!data.collectionDay || !data.week1Bins || !data.week2Bins) {
      return res.status(400).json({
        success: false,
        error: "Collection day and bin types are required",
      });
    }

    // Get user identifier from request (IP hash for anonymity)
    const userIdentifier = req.ip ? Buffer.from(req.ip).toString("base64").slice(0, 12) : undefined;

    const result = submitStreetData({
      ...data,
      userIdentifier,
    });

    return res.json(result);
  } catch (error) {
    console.error("Submit street data error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to submit street data",
    });
  }
});

/**
 * Report incorrect collection data
 * POST /api/address/report
 */
addressRouter.post("/report", async (req, res) => {
  try {
    const { streetCollectionId, suggestedCorrection } = req.body;

    if (!streetCollectionId) {
      return res.status(400).json({
        success: false,
        error: "Street collection ID is required",
      });
    }

    const userIdentifier = req.ip ? Buffer.from(req.ip).toString("base64").slice(0, 12) : undefined;

    const success = await reportIncorrectData(
      streetCollectionId,
      suggestedCorrection || {},
      userIdentifier
    );

    return res.json({
      success,
      message: success
        ? "Thank you for reporting. We will review this data."
        : "Failed to submit report",
    });
  } catch (error) {
    console.error("Report error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to submit report",
    });
  }
});

/**
 * Get a specific street collection by ID
 * GET /api/address/collection/:id
 */
addressRouter.get("/collection/:id", async (req, res) => {
  try {
    const collection = await getStreetCollectionById(req.params.id);

    if (!collection) {
      return res.status(404).json({
        success: false,
        error: "Collection data not found",
      });
    }

    return res.json({ success: true, collection });
  } catch (error) {
    console.error("Get collection error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to get collection data",
    });
  }
});

/**
 * Search existing street collections (for autocomplete)
 * GET /api/address/streets?q=main
 */
addressRouter.get("/streets", async (req, res) => {
  try {
    const query = (req.query.q as string)?.trim();

    if (!query || query.length < 2) {
      return res.json({ success: true, streets: [] });
    }

    const streets = await searchStreetCollections(query, 10);
    return res.json({ success: true, streets });
  } catch (error) {
    console.error("Search streets error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to search streets",
    });
  }
});

/**
 * Get data coverage statistics
 * GET /api/address/stats
 */
addressRouter.get("/stats", async (_, res) => {
  try {
    const stats = await getDataStats();
    res.json({ success: true, ...stats });
  } catch (error) {
    console.error("Get stats error:", error);
    res.status(500).json({ success: false, error: "Failed to get stats" });
  }
});
