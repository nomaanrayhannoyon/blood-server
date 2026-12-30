import { Router } from "express";
import { getDonorById, searchDonors } from "./utils.js";

const router = Router();

// GET: Search / list donors with filters and pagination
router.get("/", async (req, res) => {
  try {
    const result = await searchDonors({
      bloodGroup: req.query.bloodGroup as string,
      district: req.query.district as string,
      upazila: req.query.upazila as string,
      name: req.query.name as string,
      page: req.query.page as string,
      limit: req.query.limit as string,
    });
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to search donors" });
  }
});

// Alias used by the frontend search page
router.get("/search", async (req, res) => {
  try {
    const result = await searchDonors({
      bloodGroup: req.query.bloodGroup as string,
      district: req.query.district as string,
      upazila: req.query.upazila as string,
      name: req.query.name as string,
      page: req.query.page as string,
      limit: req.query.limit as string,
    });
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to search donors" });
  }
});

// GET: Get single donor by ID
router.get("/:id", async (req, res) => {
  try {
    const donor = await getDonorById(req.params.id);
    res.json({ success: true, donor });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message || "Donor not found" });
  }
});

export default router;
