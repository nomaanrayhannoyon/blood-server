import { Router } from "express";
import { getDonorById, searchDonors } from "./utils";

const router = Router();

// GET: Get donor by ID
router.get("/:id", async (req, res) => {
  try {
    const donor = await getDonorById(req.params.id);
    res.json({
      success: true,
      donor,
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message || "Donor not found",
    });
  }
});

// GET: Search donors
router.get("/", async (req, res) => {
  try {
    const donors = await searchDonors({
      bloodGroup: req.query.bloodGroup as string,
      district: req.query.district as string,
      upazila: req.query.upazila as string,
    });
    res.json({
      success: true,
      donors,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to search donors",
    });
  }
});

export default router;