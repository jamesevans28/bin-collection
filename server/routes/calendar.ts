import { Router } from "express";
import { getStreetCollectionById } from "../services/streetCollection.js";
import type { StreetCollectionData, BinType, CollectionDay } from "../../shared/types.js";
import { BIN_INFO, DAY_NAMES } from "../../shared/types.js";
import { addDays, format, startOfDay, getDay, differenceInWeeks } from "date-fns";
import ical, { ICalCalendar, ICalAlarmType } from "ical-generator";

export const calendarRouter = Router();

const DAY_INDEX_MAP: Record<CollectionDay, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

// Reference date for week calculation (a known Week 1 Monday)
const REFERENCE_DATE = new Date("2024-01-01");

/**
 * Calculate which week number (1-4) a date falls in
 */
function getWeekNumber(date: Date): 1 | 2 | 3 | 4 {
  const weeksSinceReference = differenceInWeeks(date, REFERENCE_DATE);
  return ((weeksSinceReference % 4) + 1) as 1 | 2 | 3 | 4;
}

/**
 * Get bins for a specific week, with fallback for weeks 3/4
 */
function getBinsForWeek(data: StreetCollectionData, weekNumber: 1 | 2 | 3 | 4): BinType[] {
  switch (weekNumber) {
    case 1:
      return data.week1Bins;
    case 2:
      return data.week2Bins;
    case 3:
      return data.week3Bins || data.week1Bins;
    case 4:
      return data.week4Bins || data.week2Bins;
  }
}

/**
 * Get bin emoji for display
 */
function getBinEmoji(bin: BinType): string {
  switch (bin) {
    case "garbage":
      return "🔴";
    case "recycling":
      return "🟡";
    case "green-waste":
      return "🟢";
    default:
      return "🗑️";
  }
}

/**
 * Generate ICS calendar file for a street collection
 * GET /api/calendar/:streetCollectionId/ics
 */
calendarRouter.get("/:streetCollectionId/ics", async (req, res) => {
  try {
    const { streetCollectionId } = req.params;
    const months = parseInt(req.query.months as string) || 12;
    const streetNumber = (req.query.streetNumber as string) || "";

    const collectionData = getStreetCollectionById(streetCollectionId);

    if (!collectionData) {
      return res.status(404).json({ success: false, error: "Collection data not found" });
    }

    const calendar = generateICalendar(collectionData, streetNumber, months);

    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="bin-collection-${collectionData.suburb
        .toLowerCase()
        .replace(/\s+/g, "-")}.ics"`
    );

    return res.send(calendar.toString());
  } catch (error) {
    console.error("Calendar generation error:", error);
    return res.status(500).json({ success: false, error: "Failed to generate calendar" });
  }
});

/**
 * Get Google Calendar URLs for a street collection
 * GET /api/calendar/:streetCollectionId/google
 */
calendarRouter.get("/:streetCollectionId/google", async (req, res) => {
  try {
    const { streetCollectionId } = req.params;
    const streetNumber = (req.query.streetNumber as string) || "";

    const collectionData = getStreetCollectionById(streetCollectionId);

    if (!collectionData) {
      return res.status(404).json({ success: false, error: "Collection data not found" });
    }

    const fullAddress = formatAddress(collectionData, streetNumber);
    const today = startOfDay(new Date());
    const events = generateNextCollections(collectionData, today, 4);

    const googleUrls = events.map((event) => {
      const binNames = event.bins.map((b) => BIN_INFO[b].name).join(" + ");
      const binEmojis = event.bins.map((b) => getBinEmoji(b)).join(" ");
      const title = encodeURIComponent(`${binEmojis} Bin Day: ${binNames}`);
      const details = encodeURIComponent(
        `Put out your bins tonight!\n\n${event.bins
          .map((b) => `${getBinEmoji(b)} ${BIN_INFO[b].name}`)
          .join("\n")}\n\nAddress: ${fullAddress}`
      );
      const location = encodeURIComponent(fullAddress);

      const date = event.date.replace(/-/g, "");

      return {
        date: event.date,
        bins: event.bins,
        url: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}&dates=${date}/${date}`,
      };
    });

    return res.json({ success: true, events: googleUrls });
  } catch (error) {
    console.error("Google calendar URL error:", error);
    return res
      .status(500)
      .json({ success: false, error: "Failed to generate Google Calendar URLs" });
  }
});

/**
 * Get Outlook calendar URLs for a street collection
 * GET /api/calendar/:streetCollectionId/outlook
 */
calendarRouter.get("/:streetCollectionId/outlook", async (req, res) => {
  try {
    const { streetCollectionId } = req.params;
    const streetNumber = (req.query.streetNumber as string) || "";

    const collectionData = getStreetCollectionById(streetCollectionId);

    if (!collectionData) {
      return res.status(404).json({ success: false, error: "Collection data not found" });
    }

    const fullAddress = formatAddress(collectionData, streetNumber);
    const today = startOfDay(new Date());
    const events = generateNextCollections(collectionData, today, 4);

    const outlookUrls = events.map((event) => {
      const binNames = event.bins.map((b) => BIN_INFO[b].name).join(" + ");
      const binEmojis = event.bins.map((b) => getBinEmoji(b)).join(" ");
      const title = encodeURIComponent(`${binEmojis} Bin Day: ${binNames}`);
      const body = encodeURIComponent(
        `Put out your bins tonight!\n\n${event.bins
          .map((b) => `${getBinEmoji(b)} ${BIN_INFO[b].name}`)
          .join("\n")}`
      );
      const location = encodeURIComponent(fullAddress);

      const startDate = event.date;
      const endDate = event.date;

      return {
        date: event.date,
        bins: event.bins,
        url: `https://outlook.live.com/calendar/0/deeplink/compose?subject=${title}&body=${body}&location=${location}&startdt=${startDate}&enddt=${endDate}&allday=true`,
      };
    });

    return res.json({ success: true, events: outlookUrls });
  } catch (error) {
    console.error("Outlook calendar URL error:", error);
    return res
      .status(500)
      .json({ success: false, error: "Failed to generate Outlook Calendar URLs" });
  }
});

// Helper functions

function formatAddress(data: StreetCollectionData, streetNumber: string): string {
  const parts = [];
  if (streetNumber) parts.push(streetNumber);
  parts.push(data.streetName, data.suburb, data.state, data.postcode);
  return parts.join(" ");
}

function generateICalendar(
  data: StreetCollectionData,
  streetNumber: string,
  months: number
): ICalCalendar {
  const fullAddress = formatAddress(data, streetNumber);

  const calendar = ical({
    name: `Bin Collection - ${data.suburb}`,
    description: `Bin collection calendar for ${fullAddress}`,
    timezone: "Australia/Melbourne",
    prodId: { company: "BinReminder", product: "Calendar", language: "EN" },
  });

  const today = startOfDay(new Date());
  const endDate = addDays(today, months * 30);
  const collectionDayIndex = DAY_INDEX_MAP[data.collectionDay];

  let currentDate = today;

  while (currentDate <= endDate) {
    const dayOfWeek = getDay(currentDate);

    if (dayOfWeek === collectionDayIndex) {
      const weekNumber = getWeekNumber(currentDate);
      const bins = getBinsForWeek(data, weekNumber);
      const binNames = bins.map((b) => BIN_INFO[b].name).join(" + ");
      const binEmojis = bins.map((b) => getBinEmoji(b)).join(" ");

      const event = calendar.createEvent({
        start: currentDate,
        allDay: true,
        summary: `${binEmojis} Bin Day: ${binNames}`,
        description: `Put out your bins tonight!\n\n${bins
          .map((b) => `${getBinEmoji(b)} ${BIN_INFO[b].name}: ${BIN_INFO[b].description}`)
          .join("\n\n")}\n\nAddress: ${fullAddress}`,
        location: fullAddress,
        categories: [{ name: "Bin Collection" }],
        url: `https://binreminder.com.au/collection/${data.id}`,
      });

      // Add reminder for evening before
      event.createAlarm({
        type: ICalAlarmType.display,
        trigger: -18 * 60 * 60, // 18 hours before (6 PM the day before)
      });

      // Add reminder for morning of
      event.createAlarm({
        type: ICalAlarmType.display,
        trigger: -6 * 60 * 60, // 6 hours before (6 AM day of)
      });
    }

    currentDate = addDays(currentDate, 1);
  }

  return calendar;
}

interface CollectionEventSimple {
  date: string;
  bins: BinType[];
}

function generateNextCollections(
  data: StreetCollectionData,
  startDate: Date,
  count: number
): CollectionEventSimple[] {
  const collections: CollectionEventSimple[] = [];
  const collectionDayIndex = DAY_INDEX_MAP[data.collectionDay];

  let currentDate = startDate;

  while (collections.length < count) {
    const dayOfWeek = getDay(currentDate);

    if (dayOfWeek === collectionDayIndex) {
      const weekNumber = getWeekNumber(currentDate);
      const bins = getBinsForWeek(data, weekNumber);

      collections.push({
        date: format(currentDate, "yyyy-MM-dd"),
        bins,
      });
    }

    currentDate = addDays(currentDate, 1);
  }

  return collections;
}
