import "dotenv/config";
import express, { Express, Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import cors from "cors";
import cookieParser from "cookie-parser";

import "./modules/auth/db.js";
import { authenticateToken, requireRole, errorHandler } from "./middleware/auth.js";
import { UserModel } from "./modules/auth/db.js";
import { auth as betterAuth } from "./modules/auth/better-auth.js";
import authRoutes from "./modules/auth/routes.js";
import userRoutes from "./modules/users/routes.js";
import donationRoutes from "./modules/donations/routes.js";
import donorRoutes from "./modules/donors/routes.js";
import fundingRoutes from "./modules/funding/routes.js";
import paymentRoutes, { webhookRouter } from "./modules/payments/routes.js";
import statisticRoutes from "./modules/statistics/routes.js";
import chatbotRoutes from "./modules/chatbot/routes.js";
import uploadRoutes from "./modules/uploads/routes.js";

const app: Express = express();

// Basic security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});


const allowedOrigins = [
  'http://localhost:3000/',
  process.env.CORS_ORIGIN
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
); 
app.use(
  express.json({
    limit: "10mb",
    verify: (req: any, _res, buf) => {
      // Preserve raw body for Stripe webhook signature verification
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// MongoDB connection: lazy connect for Vercel serverless compatibility
// Connect on first API request instead of at startup to avoid cold-start failures.
// Uses a shared connection promise to prevent concurrent duplicate connections.
// Failed connections can retry on subsequent requests.
let mongoConnected = false;
let mongoConnectPromise: Promise<void> | null = null;
const mongoUri = process.env.MONGODB_URI;

async function ensureMongoDBConnected(): Promise<void> {
  // If already connected, return immediately
  if (mongoConnected) {
    return;
  }

  // If a connection is already in progress, wait for it instead of starting a new one
  if (mongoConnectPromise) {
    await mongoConnectPromise;
    if (mongoConnected) {
      return;
    }
    // Connection failed, reset promise to allow retry
    mongoConnectPromise = null;
  }

  // Start new connection attempt only if URI is configured
  if (!mongoUri) {
    console.error("MONGODB_URI is not configured");
    mongoConnected = false;
    return;
  }

  mongoConnectPromise = (async () => {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      mongoConnected = true;
      console.log("Connected to MongoDB");
    } catch {
      mongoConnected = false;
      console.error("MongoDB connection error");
      // Do NOT log the full error/message to avoid exposing credentials
    } finally {
      // CRITICAL: Always reset the promise so future requests can retry
      // This is the key fix for the buffering timeout issue
      mongoConnectPromise = null;
    }
  })();

  // Wait for the connection promise to resolve/reject
  await mongoConnectPromise;

  // After the promise settles, reset it so future calls can retry
  // (This handles the case where connectMongoDB was called before the promise settled)
  mongoConnectPromise = null;
}

// Health check (public) - ensures MongoDB connection is attempted before responding
app.get("/api/health", async (_req: Request, res: Response) => {
  await ensureMongoDBConnected();
  res.status(mongoConnected ? 200 : 503).json({
    status: mongoConnected ? "ok" : "degraded",
    database: mongoConnected ? "connected" : "disconnected",
    message: "VitalDrop API is running",
  });
});

// Stripe webhook MUST be mounted before the JWT auth middleware
app.use("/api/payments/webhook", webhookRouter);

// Better Auth handler (optional session API, separate from primary JWT cookie auth)
app.all("/api/better-auth/*", async (req: Request, res: Response) => {
  try {
    await (betterAuth.handler as any)(req as any, res as any);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Better Auth error" });
  }
});

// Authentication (public)
app.use("/api/auth", authRoutes);

// Chatbot (public)
app.use("/api/chatbot", chatbotRoutes);

// Funding records (public GET, admin POST inside router)
app.use("/api/funding", fundingRoutes);

// Donor search & details (public GET)
app.use("/api/donors", donorRoutes);

// Donation requests (public GET, protected mutations inside router)
app.use("/api/donation-requests", donationRoutes);

// Protected routes
app.use("/api/users", authenticateToken, userRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/payments", authenticateToken, paymentRoutes);
app.use("/api/statistics", authenticateToken, requireRole("admin"), statisticRoutes);

// Admin promote route
app.post(
  "/api/admin/promote",
  authenticateToken,
  requireRole("admin"),
  async (req: Request, res: Response) => {
    try {
      const user = await UserModel.findByIdAndUpdate(
        req.body.userId,
        { role: "admin" },
        { new: true }
      ).select("-password");
      if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
      }
      res.json({ success: true, message: "User promoted to admin successfully", user });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message || "Failed to promote user" });
    }
  }
);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "API route not found" });
});

app.use(errorHandler());

// Root endpoint
app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    message: "VitalDrop API is running",
    health: "/api/health",
  });
});

// Vercel serverless function handler — delegates to Express app
// Vercel runtime invokes this function for each HTTP request
export default async function handler(req: Request, res: Response) {
  // Forward the request to the Express app
  // This processes all middleware, routes, error handlers, etc.
  app(req, res);
}

// Preserve named export for TypeScript compatibility and other consumers
export { app };