import { Router } from "express";
import { ZodError } from "zod";
import { authenticateToken, blockCheck, requireRole } from "../../middleware/auth.js";
import {
  getAllUsers,
  getUserById,
  updateProfile,
  updateUserBlockStatus,
  updateUserRole,
} from "./utils.js";

const router = Router();

// Self profile management (any authenticated, non-blocked user)
router.patch("/profile", authenticateToken, blockCheck(), async (req, res) => {
  try {
    const result = await updateProfile(req.user!.userId, req.body);
    res.json({ success: true, user: result.user });
  } catch (error: any) {
    handleUserError(res, error, "Failed to update profile");
  }
});

// Get all users with pagination and role/search filtering (admin only)
router.get("/", authenticateToken, requireRole("admin"), async (req, res) => {
  try {
    const result = await getAllUsers({
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10,
      role: req.query.role as string,
      search: req.query.search as string,
    });
    res.json({ success: true, ...result });
  } catch (error: any) {
    handleUserError(res, error, "Failed to fetch users");
  }
});

// Get user by ID (admin only)
router.get("/:id", authenticateToken, requireRole("admin"), async (req, res) => {
  try {
    const user = await getUserById(req.params.id);
    res.json({ success: true, user });
  } catch (error: any) {
    handleUserError(res, error, "User not found", 404);
  }
});

// Block / Unblock a user (admin only)
router.patch("/:id/block", authenticateToken, requireRole("admin"), async (req, res) => {
  try {
    if (req.params.id === req.user!.userId) {
      return res.status(400).json({ success: false, message: "You cannot block yourself" });
    }
    const result = await updateUserBlockStatus(req.params.id, req.body.isBlocked);
    res.json({ success: true, user: result.user });
  } catch (error: any) {
    handleUserError(res, error, "Failed to update user block status");
  }
});

// Change a user's role (admin only)
router.patch("/:id/role", authenticateToken, requireRole("admin"), async (req, res) => {
  try {
    if (req.params.id === req.user!.userId) {
      return res.status(400).json({ success: false, message: "You cannot change your own role" });
    }
    const result = await updateUserRole(req.params.id, req.body.role);
    res.json({ success: true, user: result.user });
  } catch (error: any) {
    handleUserError(res, error, "Failed to update user role");
  }
});

function handleUserError(res: any, error: any, fallback: string, defaultStatus = 400) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: error.issues[0]?.message || fallback,
      errors: error.flatten().fieldErrors,
    });
  }
  return res.status(error.statusCode || defaultStatus).json({
    success: false,
    message: error.message || fallback,
  });
}

export default router;
