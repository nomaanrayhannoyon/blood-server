import { Router } from "express";
import { login, register, getCurrentUser, logout } from "../utils/auth-utils";

const router = Router();

// POST: User Registration
router.post("/register", async (req, res) => {
  try {
    const result = await register(req.body);
    res.status(201).json({
      success: true,
      user: result.user,
      session: result.session,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Registration failed",
    });
  }
});

// POST: User Login
router.post("/login", async (req, res) => {
  try {
    const result = await login(req.body);
    res.json({
      success: true,
      user: result.user,
      session: result.session,
    });
  } catch (error: any) {
    res.status(401).json({
      success: false,
      message: error.message || "Login failed",
    });
  }
});

// GET: Get current user
router.get("/me", async (req, res) => {
  try {
    const user = await getCurrentUser();
    res.json({
      success: true,
      user,
    });
  } catch (error: any) {
    res.status(401).json({
      success: false,
      message: error.message || "Unauthorized",
    });
  }
});

// POST: User Logout
router.post("/logout", async (req, res) => {
  try {
    await logout();
    res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Logout failed",
    });
  }
});

export default router;