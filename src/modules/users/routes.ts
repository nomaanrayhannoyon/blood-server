import { Router } from "express";
import { getAllUsers, getUserById, updateUserBlockStatus, updateUserRole } from "./utils";

const router = Router();

// GET: Get all users (admin only)
router.get("/", async (req, res) => {
  try {
    const users = await getAllUsers();
    res.json({
      success: true,
      users,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch users",
    });
  }
});

// GET: Get user by ID
router.get("/:id", async (req, res) => {
  try {
    const user = await getUserById(req.params.id);
    res.json({
      success: true,
      user,
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message || "User not found",
    });
  }
});

// PATCH: Block/Unblock user (admin only)
router.patch("/:id/block", async (req, res) => {
  try {
    const result = await updateUserBlockStatus(req.params.id, req.body.isBlocked);
    res.json({
      success: true,
      user: result.user,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update user block status",
    });
  }
});

// PATCH: Update user role (admin only)
router.patch("/:id/role", async (req, res) => {
  try {
    const result = await updateUserRole(req.params.id, req.body.role);
    res.json({
      success: true,
      user: result.user,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update user role",
    });
  }
});

export default router;