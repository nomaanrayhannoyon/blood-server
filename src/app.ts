import "dotenv/config";
import express, { Express, Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import Stripe from "stripe";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./modules/auth/routes";
import userRoutes from "./modules/users/routes";
import donationRoutes from "./modules/donations/routes";
import donorRoutes from "./modules/donors/routes";
import fundingRoutes from "./modules/funding/routes";
import paymentRoutes from "./modules/payments/routes";
import statisticRoutes from "./modules/statistics/routes";
import chatbotRoutes from "./modules/chatbot/routes";

// Initialize Express
const app: Express = express();
const PORT = process.env.PORT || 5000;

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || "vitaldrop-jwt-secret-change-in-production";

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true,
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Raw body middleware for Stripe webhooks
app.use("/api/payments/webhook", (req: Request, res, next) => {
  req.rawBody = req.body;
  next();
});

app.use(cookieParser());

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI!)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });

// ==========================================
// Authentication Middleware
// ==========================================

// Authenticate JWT token from cookie
function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.auth_token;
  
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access denied. No token provided.",
    });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { 
      userId: string; 
      role: string; 
      isBlocked: boolean 
    };
    
    // Attach user to request
    req.user = decoded;
    next();
  } catch (error: any) {
    return res.status(403).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
}

// Role-based access middleware
function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthenticated",
      });
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. Requires role: ${allowedRoles.join(", ")}`,
      });
    }
    
    if (req.user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Account is blocked",
      });
    }
    
    next();
  };
}

// Block check middleware
function blockCheck() {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.user?.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Please contact support.",
      });
    }
    next();
  };
}

// ==========================================
// Auth Routes
// ==========================================

// POST: User Registration
app.post("/api/auth/register", async (req: Request, res: Response) => {
  try {
    const { fullName, email, password, confirmPassword, bloodGroup, district, upazila } = req.body;
    
    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }
    
    // Check if user already exists
    const existingUser = await mongoose.models.User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists with this email",
      });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: "", // Will be set after DB insert
        role: "donor",  // New users automatically get Donor role
        isBlocked: false,
        fullName,
        email,
        bloodGroup,
        district,
        upazila,
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );
    
    // Create user in MongoDB
    const user = new mongoose.models.User({
      name: fullName,
      email,
      password: password, // In production, use bcrypt hash
      bloodGroup,
      district,
      upazila,
      role: "donor",
      isBlocked: false,
    });
    
    await user.save();
    
    // Update token with actual userId
    const finalToken = jwt.sign(
      { userId: user._id, role: "donor", isBlocked: false, fullName, email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );
    
    // Set auth cookie
    res.cookie("auth_token", finalToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
    
    res.status(201).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        bloodGroup: user.bloodGroup,
        district: user.district,
        upazila: user.upazila,
        role: user.role,
        isBlocked: user.isBlocked,
      },
      token: finalToken,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Registration failed",
    });
  }
});

// POST: User Login
app.post("/api/auth/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const user = await mongoose.models.User.findOne({ email }).select("+password");
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }
    
    // Simple password check (in production use bcrypt)
    if (user.password !== password) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }
    
    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Account is blocked",
      });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role, isBlocked: user.isBlocked, fullName: user.name, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );
    
    // Set auth cookie
    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        bloodGroup: user.bloodGroup,
        district: user.district,
        upazila: user.upazila,
        role: user.role,
        isBlocked: user.isBlocked,
      },
      token,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Login failed",
    });
  }
});

// GET: Get current user
app.get("/api/auth/me", authenticateToken, async (req: Request, res: Response) => {
  try {
    const user = await mongoose.models.User.findById(req.user?.userId).select(
      "-password"
    );
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        bloodGroup: user.bloodGroup,
        district: user.district,
        upazila: user.upazila,
        avatar: user.avatar,
        role: user.role,
        isBlocked: user.isBlocked,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch user",
    });
  }
});

// POST: User Logout
app.post("/api/auth/logout", (req: Request, res: Response) => {
  res.clearCookie("auth_token");
  res.json({
    success: true,
    message: "Logged out successfully",
  });
});

// ==========================================
// Protected Routes (using authenticateToken)
// ==========================================

// Users routes (with auth middleware)
app.use("/api/users", authenticateToken, userRoutes);

// Donation requests routes (with auth middleware)
app.use("/api/donation-requests", authenticateToken, donationRoutes);

// Donors routes (with auth middleware)
app.use("/api/donors", authenticateToken, donorRoutes);

// Funding routes (with auth middleware)
app.use("/api/funding", authenticateToken, fundingRoutes);

// Payment routes (with auth middleware)
app.use("/api/payments", authenticateToken, paymentRoutes);

// Statistics routes (with auth middleware - admin only)
app.use("/api/statistics", authenticateToken, requireRole("admin"), statisticRoutes);

// Chatbot routes (public)
app.use("/api/chatbot", chatbotRoutes);

// Health check route
app.get("/api/health", (req: Request, res: Response) => {
  res.json({ status: "ok", message: "VitalDrop API is running" });
});

// Admin promote route
app.post("/api/admin/promote", authenticateToken, requireRole("admin"), async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;
    
    const user = await mongoose.models.User.findByIdAndUpdate(
      userId,
      { role: "admin" },
      { new: true }
    ).select("-password");
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    
    res.json({
      success: true,
      message: "User promoted to admin successfully",
      user,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to promote user",
    });
  }
});

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error("Error handler:", err);
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`VitalDrop server running on port ${PORT}`);
});

export { app };