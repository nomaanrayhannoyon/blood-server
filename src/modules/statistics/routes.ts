import { Router } from "express";
import { getStatistics } from "./utils.js";

const router = Router();

// GET: Get donation statistics
router.get("/", async (req, res) => {
  try {
    const stats = await getStatistics();
    res.json({
      success: true,
      statistics: stats,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch statistics",
    });
  }
});

export default router;