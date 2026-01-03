import { Router } from "express";
import { docClient, TABLES, generateId, PutCommand, ScanCommand } from "../database.js";

export const feedbackRouter = Router();

interface FeedbackItem {
  id: string;
  name: string;
  email: string;
  message: string;
  type: "feedback" | "bug" | "feature" | "other";
  status: "new" | "read" | "resolved";
  userAgent?: string;
  createdAt: string;
}

/**
 * Submit feedback
 * POST /api/feedback
 */
feedbackRouter.post("/", async (req, res) => {
  try {
    const { name, email, message, type = "feedback" } = req.body;

    if (!message || message.trim().length < 10) {
      return res.status(400).json({
        success: false,
        error: "Please provide a message with at least 10 characters",
      });
    }

    // Basic email validation if provided
    if (email && !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid email address",
      });
    }

    const now = new Date().toISOString();
    const feedbackItem: FeedbackItem = {
      id: generateId(),
      name: name?.trim() || "Anonymous",
      email: email?.trim() || "",
      message: message.trim(),
      type: ["feedback", "bug", "feature", "other"].includes(type) ? type : "feedback",
      status: "new",
      userAgent: req.get("User-Agent"),
      createdAt: now,
    };

    await docClient.send(
      new PutCommand({
        TableName: TABLES.FEEDBACK,
        Item: feedbackItem,
      })
    );

    return res.json({
      success: true,
      message: "Thank you for your feedback! We appreciate you taking the time to help us improve.",
    });
  } catch (error) {
    console.error("Feedback submission error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to submit feedback. Please try again later.",
    });
  }
});

/**
 * Get all feedback (admin only - would need auth in production)
 * GET /api/feedback
 */
feedbackRouter.get("/", async (req, res) => {
  try {
    // In production, this should be protected by authentication
    const adminKey = req.query.key;
    if (adminKey !== process.env.ADMIN_KEY) {
      return res.status(403).json({ success: false, error: "Unauthorized" });
    }

    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLES.FEEDBACK,
      })
    );

    const feedback = (result.Items || []).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return res.json({ success: true, feedback });
  } catch (error) {
    console.error("Get feedback error:", error);
    return res.status(500).json({ success: false, error: "Failed to get feedback" });
  }
});
