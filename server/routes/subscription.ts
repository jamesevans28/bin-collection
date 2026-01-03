import { Router } from "express";
import webpush from "web-push";
import {
  docClient,
  TABLES,
  generateId,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  ScanCommand,
} from "../database.js";
import { getStreetCollectionById } from "../services/streetCollection.js";
import type { Subscription, ReminderTime } from "../../shared/types.js";

export const subscriptionRouter = Router();

// Configure web-push with VAPID keys
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || "";
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || "";

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    "mailto:" + (process.env.VAPID_EMAIL || "admin@binreminder.com.au"),
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY
  );
}

/**
 * Get VAPID public key for client
 * GET /api/subscription/vapid-key
 */
subscriptionRouter.get("/vapid-key", (_, res) => {
  if (!VAPID_PUBLIC_KEY) {
    return res.status(503).json({
      success: false,
      error: "Push notifications not configured",
    });
  }
  res.json({ success: true, publicKey: VAPID_PUBLIC_KEY });
});

/**
 * Create or update push subscription
 * POST /api/subscription
 */
subscriptionRouter.post("/", async (req, res) => {
  try {
    const { streetCollectionId, streetNumber, subscription, reminderTime } = req.body;

    if (!streetCollectionId || !streetNumber || !subscription || !reminderTime) {
      return res.status(400).json({
        success: false,
        error:
          "Missing required fields: streetCollectionId, streetNumber, subscription, reminderTime",
      });
    }

    // Verify street collection exists
    const collectionData = await getStreetCollectionById(streetCollectionId);
    if (!collectionData) {
      return res.status(404).json({
        success: false,
        error: "Street collection not found",
      });
    }

    const endpoint = subscription.endpoint;
    const keys = subscription.keys as { p256dh: string; auth: string };
    const now = new Date().toISOString();

    // Check if subscription with this endpoint exists
    const existingResult = await docClient.send(
      new ScanCommand({
        TableName: TABLES.SUBSCRIPTIONS,
        FilterExpression: "#endpoint = :endpoint",
        ExpressionAttributeNames: { "#endpoint": "endpoint" },
        ExpressionAttributeValues: { ":endpoint": endpoint },
        Limit: 1,
      })
    );

    let subscriptionId: string;

    if (existingResult.Items && existingResult.Items.length > 0) {
      // Update existing subscription
      subscriptionId = existingResult.Items[0].id as string;
      await docClient.send(
        new UpdateCommand({
          TableName: TABLES.SUBSCRIPTIONS,
          Key: { id: subscriptionId },
          UpdateExpression:
            "SET streetCollectionId = :scid, streetNumber = :sn, reminderTime = :rt, enabled = :e, updatedAt = :now",
          ExpressionAttributeValues: {
            ":scid": streetCollectionId,
            ":sn": streetNumber,
            ":rt": reminderTime,
            ":e": true,
            ":now": now,
          },
        })
      );
    } else {
      // Create new subscription
      subscriptionId = generateId();
      await docClient.send(
        new PutCommand({
          TableName: TABLES.SUBSCRIPTIONS,
          Item: {
            id: subscriptionId,
            streetCollectionId,
            streetNumber,
            endpoint,
            p256dh: keys.p256dh,
            auth: keys.auth,
            reminderTime,
            enabled: true,
            createdAt: now,
            updatedAt: now,
          },
        })
      );
    }

    return res.json({
      success: true,
      subscriptionId,
    });
  } catch (error) {
    console.error("Subscription error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to create subscription",
    });
  }
});

/**
 * Update subscription settings
 * PATCH /api/subscription/:id
 */
subscriptionRouter.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { reminderTime, enabled } = req.body;

    const updateExpressions: string[] = ["updatedAt = :now"];
    const expressionValues: Record<string, any> = { ":now": new Date().toISOString() };

    if (reminderTime !== undefined) {
      updateExpressions.push("reminderTime = :rt");
      expressionValues[":rt"] = reminderTime;
    }
    if (enabled !== undefined) {
      updateExpressions.push("enabled = :e");
      expressionValues[":e"] = enabled;
    }

    await docClient.send(
      new UpdateCommand({
        TableName: TABLES.SUBSCRIPTIONS,
        Key: { id },
        UpdateExpression: `SET ${updateExpressions.join(", ")}`,
        ExpressionAttributeValues: expressionValues,
      })
    );

    return res.json({ success: true });
  } catch (error) {
    console.error("Update subscription error:", error);
    return res.status(500).json({ success: false, error: "Failed to update subscription" });
  }
});

/**
 * Delete subscription
 * DELETE /api/subscription/:id
 */
subscriptionRouter.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await docClient.send(
      new DeleteCommand({
        TableName: TABLES.SUBSCRIPTIONS,
        Key: { id },
      })
    );

    return res.json({ success: true });
  } catch (error) {
    console.error("Delete subscription error:", error);
    return res.status(500).json({ success: false, error: "Failed to delete subscription" });
  }
});

/**
 * Delete subscription by endpoint (for when user unsubscribes)
 * DELETE /api/subscription/endpoint
 */
subscriptionRouter.delete("/by-endpoint", async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({ success: false, error: "Endpoint required" });
    }

    // Find subscription by endpoint
    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLES.SUBSCRIPTIONS,
        FilterExpression: "#endpoint = :endpoint",
        ExpressionAttributeNames: { "#endpoint": "endpoint" },
        ExpressionAttributeValues: { ":endpoint": endpoint },
      })
    );

    if (result.Items && result.Items.length > 0) {
      for (const item of result.Items) {
        await docClient.send(
          new DeleteCommand({
            TableName: TABLES.SUBSCRIPTIONS,
            Key: { id: item.id },
          })
        );
      }
    }

    return res.json({ success: true });
  } catch (error) {
    console.error("Delete subscription by endpoint error:", error);
    return res.status(500).json({ success: false, error: "Failed to delete subscription" });
  }
});

/**
 * Get subscription status for a street collection
 * GET /api/subscription/status/:streetCollectionId
 */
subscriptionRouter.get("/status/:streetCollectionId", async (req, res) => {
  try {
    const { streetCollectionId } = req.params;
    const { endpoint } = req.query;

    let subscription: any = null;

    if (endpoint) {
      const result = await docClient.send(
        new ScanCommand({
          TableName: TABLES.SUBSCRIPTIONS,
          FilterExpression: "streetCollectionId = :scid AND #endpoint = :endpoint",
          ExpressionAttributeNames: { "#endpoint": "endpoint" },
          ExpressionAttributeValues: {
            ":scid": streetCollectionId,
            ":endpoint": endpoint,
          },
          Limit: 1,
        })
      );
      subscription = result.Items?.[0];
    } else {
      const result = await docClient.send(
        new ScanCommand({
          TableName: TABLES.SUBSCRIPTIONS,
          FilterExpression: "streetCollectionId = :scid",
          ExpressionAttributeValues: { ":scid": streetCollectionId },
          Limit: 1,
        })
      );
      subscription = result.Items?.[0];
    }

    return res.json({
      success: true,
      hasSubscription: !!subscription,
      subscription: subscription
        ? {
            id: subscription.id,
            streetNumber: subscription.streetNumber,
            reminderTime: subscription.reminderTime as ReminderTime,
            enabled: !!subscription.enabled,
          }
        : null,
    });
  } catch (error) {
    console.error("Get subscription status error:", error);
    return res.status(500).json({ success: false, error: "Failed to get subscription status" });
  }
});

/**
 * Test push notification
 * POST /api/subscription/test/:id
 */
subscriptionRouter.post("/test/:id", async (req, res) => {
  try {
    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
      return res.status(503).json({
        success: false,
        error: "Push notifications not configured",
      });
    }

    const { id } = req.params;

    // Get subscription
    const subResult = await docClient.send(
      new GetCommand({
        TableName: TABLES.SUBSCRIPTIONS,
        Key: { id },
      })
    );

    if (!subResult.Item) {
      return res.status(404).json({ success: false, error: "Subscription not found" });
    }

    const subscription = subResult.Item;

    const pushSubscription = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.p256dh,
        auth: subscription.auth,
      },
    };

    const payload = JSON.stringify({
      title: "Bin Reminder Test",
      body: "Push notifications are working! 🎉",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-72.png",
      tag: "test-notification",
      data: {
        type: "test",
        url: "/",
      },
    });

    await webpush.sendNotification(pushSubscription, payload);

    return res.json({ success: true, message: "Test notification sent" });
  } catch (error: any) {
    console.error("Test notification error:", error);

    // Handle expired subscription
    if (error.statusCode === 410) {
      await docClient.send(
        new DeleteCommand({
          TableName: TABLES.SUBSCRIPTIONS,
          Key: { id: req.params.id },
        })
      );
      return res.status(410).json({
        success: false,
        error: "Subscription expired and has been removed",
      });
    }

    return res.status(500).json({ success: false, error: "Failed to send test notification" });
  }
});
