import webpush from "web-push";
import { getDatabase, initDatabase } from "../database.js";
import { BIN_INFO, BinType, StreetCollectionData, CollectionDay } from "../../shared/types.js";
import { addDays, format, startOfDay, getDay, isSameDay, differenceInWeeks } from "date-fns";
import dotenv from "dotenv";

dotenv.config();

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || "";
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || "";

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    "mailto:" + (process.env.VAPID_EMAIL || "admin@binreminder.com.au"),
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY
  );
}

const DAY_INDEX_MAP: Record<CollectionDay, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

// Reference date for week calculation
const REFERENCE_DATE = new Date("2024-01-01");

interface SubscriptionWithStreetData {
  subscription_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  reminder_time: string;
  street_collection_id: string;
  street_number: string;
  street_name: string;
  suburb: string;
  postcode: string;
  state: string;
  collection_day: CollectionDay;
  week_1_bins: string;
  week_2_bins: string;
  week_3_bins: string | null;
  week_4_bins: string | null;
}

/**
 * Calculate which week number (1-4) a date falls in
 */
function getWeekNumber(date: Date): 1 | 2 | 3 | 4 {
  const weeksSinceReference = differenceInWeeks(date, REFERENCE_DATE);
  return ((weeksSinceReference % 4) + 1) as 1 | 2 | 3 | 4;
}

/**
 * Get bins for a specific week
 */
function getBinsForWeek(sub: SubscriptionWithStreetData, weekNumber: 1 | 2 | 3 | 4): BinType[] {
  try {
    switch (weekNumber) {
      case 1:
        return JSON.parse(sub.week_1_bins);
      case 2:
        return JSON.parse(sub.week_2_bins);
      case 3:
        return sub.week_3_bins ? JSON.parse(sub.week_3_bins) : JSON.parse(sub.week_1_bins);
      case 4:
        return sub.week_4_bins ? JSON.parse(sub.week_4_bins) : JSON.parse(sub.week_2_bins);
    }
  } catch {
    return ["garbage"];
  }
}

/**
 * Get emoji for bin type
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
 * Send notifications to all subscribers who should receive a reminder now
 */
export async function sendScheduledNotifications(): Promise<void> {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    console.log("Push notifications not configured, skipping");
    return;
  }

  const db = getDatabase();
  const now = new Date();
  const currentHour = now.getHours();
  const today = startOfDay(now);
  const tomorrow = addDays(today, 1);

  console.log(`Running notification check at ${format(now, "yyyy-MM-dd HH:mm:ss")}`);

  // Determine which reminder type to send based on current time
  // 6:00 AM - morning-of reminders
  // 6:00 PM - evening-before reminders
  let reminderTypes: string[] = [];

  if (currentHour >= 5 && currentHour < 7) {
    reminderTypes = ["morning-of", "both"];
  } else if (currentHour >= 17 && currentHour < 19) {
    reminderTypes = ["evening-before", "both"];
  } else {
    console.log("Not a notification time window");
    return;
  }

  // Get all enabled subscriptions with street collection data
  const subscriptions = db
    .prepare(
      `
    SELECT 
      s.id as subscription_id,
      s.endpoint,
      s.p256dh,
      s.auth,
      s.reminder_time,
      s.street_number,
      sc.id as street_collection_id,
      sc.street_name,
      sc.suburb,
      sc.postcode,
      sc.state,
      sc.collection_day,
      sc.week_1_bins,
      sc.week_2_bins,
      sc.week_3_bins,
      sc.week_4_bins
    FROM subscriptions s
    JOIN street_collections sc ON s.street_collection_id = sc.id
    WHERE s.enabled = 1
    AND s.reminder_time IN (${reminderTypes.map(() => "?").join(",")})
  `
    )
    .all(...reminderTypes) as SubscriptionWithStreetData[];

  console.log(`Found ${subscriptions.length} subscriptions to check`);

  let sentCount = 0;
  let errorCount = 0;

  for (const sub of subscriptions) {
    try {
      // Check if this address has a collection on the relevant day
      const collectionDayIndex = DAY_INDEX_MAP[sub.collection_day];
      const isEveningBefore = reminderTypes.includes("evening-before");
      const targetDate = isEveningBefore ? tomorrow : today;
      const targetDayOfWeek = getDay(targetDate);

      // Skip if not collection day (accounting for Sunday = 0)
      if (targetDayOfWeek !== collectionDayIndex) {
        continue;
      }

      // Get bins for this collection week
      const weekNumber = getWeekNumber(targetDate);
      const bins = getBinsForWeek(sub, weekNumber);

      // Check if we already sent a notification today
      const alreadySent = db
        .prepare(
          `
        SELECT 1 FROM notification_log 
        WHERE subscription_id = ? 
        AND date(sent_at) = date('now')
        AND notification_type = ?
        AND success = 1
      `
        )
        .get(sub.subscription_id, isEveningBefore ? "evening" : "morning");

      if (alreadySent) {
        console.log(`Already notified ${sub.subscription_id} today`);
        continue;
      }

      // Send notification
      await sendNotification(sub, bins, isEveningBefore);

      // Log success
      db.prepare(
        `
        INSERT INTO notification_log (subscription_id, notification_type, success)
        VALUES (?, ?, 1)
      `
      ).run(sub.subscription_id, isEveningBefore ? "evening" : "morning");

      sentCount++;
    } catch (error: any) {
      console.error(`Error processing subscription ${sub.subscription_id}:`, error.message);

      // Log failure
      db.prepare(
        `
        INSERT INTO notification_log (subscription_id, notification_type, success, error_message)
        VALUES (?, ?, 0, ?)
      `
      ).run(
        sub.subscription_id,
        reminderTypes.includes("evening-before") ? "evening" : "morning",
        error.message
      );

      // If subscription is gone (410), remove it
      if (error.statusCode === 410) {
        db.prepare("DELETE FROM subscriptions WHERE id = ?").run(sub.subscription_id);
        console.log(`Removed expired subscription ${sub.subscription_id}`);
      }

      errorCount++;
    }
  }

  console.log(`Notification run complete: ${sentCount} sent, ${errorCount} errors`);
}

async function sendNotification(
  sub: SubscriptionWithStreetData,
  bins: BinType[],
  isEveningBefore: boolean
): Promise<void> {
  const binNames = bins.map((b) => BIN_INFO[b].name).join(" + ");
  const binEmojis = bins.map((b) => getBinEmoji(b)).join(" ");

  const title = isEveningBefore ? `🗑️ Tomorrow: Bin Day!` : `🗑️ Today: Bin Day!`;

  const body = isEveningBefore
    ? `Put out your bins tonight: ${binEmojis} ${binNames}`
    : `Collection today: ${binEmojis} ${binNames}`;

  const fullAddress = sub.street_number
    ? `${sub.street_number} ${sub.street_name}, ${sub.suburb}`
    : `${sub.street_name}, ${sub.suburb}`;

  const payload = JSON.stringify({
    title,
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-72.png",
    tag: `bin-reminder-${format(new Date(), "yyyy-MM-dd")}`,
    data: {
      url: `/collection/${sub.street_collection_id}`,
      streetCollectionId: sub.street_collection_id,
      address: fullAddress,
    },
    actions: [
      {
        action: "view",
        title: "View Schedule",
      },
    ],
    requireInteraction: false,
    vibrate: [200, 100, 200],
  });

  const pushSubscription = {
    endpoint: sub.endpoint,
    keys: {
      p256dh: sub.p256dh,
      auth: sub.auth,
    },
  };

  await webpush.sendNotification(pushSubscription, payload);
  console.log(`Sent ${isEveningBefore ? "evening" : "morning"} notification to ${fullAddress}`);
}

/**
 * Manual test function - send a test notification
 */
export async function sendTestNotification(subscriptionId: string): Promise<void> {
  const db = getDatabase();

  const sub = db
    .prepare(
      `
    SELECT 
      s.id as subscription_id,
      s.endpoint,
      s.p256dh,
      s.auth,
      s.reminder_time,
      s.street_number,
      sc.id as street_collection_id,
      sc.street_name,
      sc.suburb,
      sc.postcode,
      sc.state,
      sc.collection_day,
      sc.week_1_bins,
      sc.week_2_bins,
      sc.week_3_bins,
      sc.week_4_bins
    FROM subscriptions s
    JOIN street_collections sc ON s.street_collection_id = sc.id
    WHERE s.id = ?
  `
    )
    .get(subscriptionId) as SubscriptionWithStreetData | undefined;

  if (!sub) {
    throw new Error("Subscription not found");
  }

  const weekNumber = getWeekNumber(new Date());
  const bins = getBinsForWeek(sub, weekNumber);
  await sendNotification(sub, bins, true);
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  initDatabase();
  sendScheduledNotifications()
    .then(() => {
      console.log("Notification job complete");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Notification job failed:", err);
      process.exit(1);
    });
}
