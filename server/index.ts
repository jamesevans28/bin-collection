import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import dotenv from "dotenv";
import { addressRouter } from "./routes/address.js";
import { collectionRouter } from "./routes/collection.js";
import { subscriptionRouter } from "./routes/subscription.js";
import { calendarRouter } from "./routes/calendar.js";
import { feedbackRouter } from "./routes/feedback.js";
import { initDatabase } from "./database.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: false, // Allow inline scripts for development
  })
);
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true,
  })
);
app.use(compression());
app.use(express.json());

// Health check
app.get("/api/health", (_, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/address", addressRouter);
app.use("/api/collection", collectionRouter);
app.use("/api/subscription", subscriptionRouter);
app.use("/api/calendar", calendarRouter);
app.use("/api/feedback", feedbackRouter);

// Error handling
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Server error:", err);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === "production" ? "Internal server error" : err.message,
  });
});

// Initialize database and start server
async function start() {
  try {
    await initDatabase();
    console.log("Database initialized");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

start();
