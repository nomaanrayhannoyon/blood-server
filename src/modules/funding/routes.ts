import { Router } from "express";
import { getFundingRecords, createFundingRecord } from "./utils";

const router = Router();

// GET: Get all funding records
router.get("/", async (req, res) => {
  try {
    const records = await getFundingRecords();
    res.json({
      success: true,
      records,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch funding records",
    });
  }
});

// POST: Create new funding record
router.post("/", async (req, res) => {
  try {
    const record = await createFundingRecord(req.body);
    res.status(201).json({
      success: true,
      record,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to create funding record",
    });
  }
});

export default router;