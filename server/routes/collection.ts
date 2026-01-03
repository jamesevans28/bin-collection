import { Router } from "express";
import { getStreetCollectionById } from "../services/streetCollection.js";
import type {
  CollectionEvent,
  StreetCollectionData,
  BinType,
  CollectionDay,
} from "../../shared/types.js";
import {
  addDays,
  format,
  parseISO,
  startOfDay,
  isSameDay,
  isAfter,
  isBefore,
  getDay,
  differenceInWeeks,
} from "date-fns";

export const collectionRouter = Router();

const DAY_INDEX_MAP: Record<CollectionDay, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

// Reference date for week calculations (Monday of a known week 1)
const REFERENCE_DATE = new Date("2024-01-01"); // Jan 1, 2024 was a Monday

/**
 * Get collection calendar for a street collection
 * GET /api/collection/:streetCollectionId?start=2024-01-01&end=2024-12-31
 */
collectionRouter.get("/:streetCollectionId", async (req, res) => {
  try {
    const { streetCollectionId } = req.params;
    const startDate = req.query.start
      ? parseISO(req.query.start as string)
      : startOfDay(new Date());
    const endDate = req.query.end ? parseISO(req.query.end as string) : addDays(startDate, 90); // Default to 3 months

    const collectionData = await getStreetCollectionById(streetCollectionId);

    if (!collectionData) {
      return res.status(404).json({
        success: false,
        streetCollection: null,
        collections: [],
        nextCollection: null,
        error: "Street collection data not found",
      });
    }

    const collections = generateCollectionCalendar(collectionData, startDate, endDate);
    const today = startOfDay(new Date());

    // Find next collection
    const nextCollection =
      collections.find((c) => {
        const collectionDate = parseISO(c.date);
        return isAfter(collectionDate, today) || isSameDay(collectionDate, today);
      }) || null;

    // Mark today and tomorrow
    const tomorrow = addDays(today, 1);
    collections.forEach((c) => {
      const collectionDate = parseISO(c.date);
      c.isToday = isSameDay(collectionDate, today);
      c.isTomorrow = isSameDay(collectionDate, tomorrow);
    });

    return res.json({
      success: true,
      streetCollection: collectionData,
      collections,
      nextCollection,
    });
  } catch (error) {
    console.error("Collection calendar error:", error);
    return res.status(500).json({
      success: false,
      streetCollection: null,
      collections: [],
      nextCollection: null,
      error: "Failed to generate collection calendar",
    });
  }
});

/**
 * Get next collection for a street (lightweight endpoint)
 * GET /api/collection/:streetCollectionId/next
 */
collectionRouter.get("/:streetCollectionId/next", async (req, res) => {
  try {
    const { streetCollectionId } = req.params;

    const collectionData = await getStreetCollectionById(streetCollectionId);

    if (!collectionData) {
      return res.status(404).json({ success: false, error: "Collection data not found" });
    }

    const today = startOfDay(new Date());
    const collections = generateCollectionCalendar(collectionData, today, addDays(today, 14));

    const tomorrow = addDays(today, 1);
    const nextCollection = collections.find((c) => {
      const collectionDate = parseISO(c.date);
      return isAfter(collectionDate, today) || isSameDay(collectionDate, today);
    });

    if (nextCollection) {
      const collectionDate = parseISO(nextCollection.date);
      nextCollection.isToday = isSameDay(collectionDate, today);
      nextCollection.isTomorrow = isSameDay(collectionDate, tomorrow);
    }

    return res.json({
      success: true,
      streetCollection: collectionData,
      nextCollection: nextCollection || null,
    });
  } catch (error) {
    console.error("Next collection error:", error);
    return res.status(500).json({ success: false, error: "Failed to get next collection" });
  }
});

/**
 * Calculate which week of the 4-week rotation a date falls in
 * Returns 1, 2, 3, or 4
 */
function getWeekNumber(date: Date): 1 | 2 | 3 | 4 {
  const weeksDiff = differenceInWeeks(date, REFERENCE_DATE);
  const weekInCycle = ((weeksDiff % 4) + 4) % 4; // Handle negative numbers
  return (weekInCycle + 1) as 1 | 2 | 3 | 4;
}

/**
 * Get bins for a specific week number based on collection data
 */
function getBinsForWeek(
  collectionData: StreetCollectionData,
  weekNumber: 1 | 2 | 3 | 4
): BinType[] {
  switch (weekNumber) {
    case 1:
      return collectionData.week1Bins;
    case 2:
      return collectionData.week2Bins;
    case 3:
      return collectionData.week3Bins || collectionData.week1Bins;
    case 4:
      return collectionData.week4Bins || collectionData.week2Bins;
  }
}

/**
 * Generate collection calendar based on street collection data
 * Supports 4-week rotation patterns (defaults to 2-week if week3/4 not specified)
 */
function generateCollectionCalendar(
  collectionData: StreetCollectionData,
  startDate: Date,
  endDate: Date
): CollectionEvent[] {
  const collections: CollectionEvent[] = [];
  const collectionDayIndex = DAY_INDEX_MAP[collectionData.collectionDay];

  let currentDate = startDate;

  while (isBefore(currentDate, endDate) || isSameDay(currentDate, endDate)) {
    const dayOfWeek = getDay(currentDate);

    // Check if this is the collection day (adjusting for Sunday = 0)
    if (dayOfWeek === collectionDayIndex) {
      // Determine which week of the 4-week rotation
      const weekNumber = getWeekNumber(currentDate);
      const bins = getBinsForWeek(collectionData, weekNumber);

      collections.push({
        date: format(currentDate, "yyyy-MM-dd"),
        bins,
        isToday: false,
        isTomorrow: false,
        dayOfWeek: collectionData.collectionDay,
      });
    }

    currentDate = addDays(currentDate, 1);
  }

  return collections;
}
