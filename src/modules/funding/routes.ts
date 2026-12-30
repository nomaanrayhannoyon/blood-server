import { Router } from "express";
import { ZodError } from "zod";
import { authenticateToken, requireRole } from "../../middleware/auth.js";
import { createFundingRecord, getFundingRecords } from "./utils.js";

const router = Router();

// Public funding records listing
router.get("/", async (req, res) => {
  try {
    const result = await getFundingRecords(
      Number(req.query.page) || 1,
      Number(req.query.limit) || 50
    );
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch funding records" });
  }
});

// Admin-created funding campaigns only. Donor contributions must go through Stripe.
router.post("/", authenticateToken, requireRole("admin"), async (req, res) => {
  try {
    const record = await createFundingRecord(req.body, req.user!.userId);
    res.status(201).json({ success: true, record });
  } catch (error: any) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid funding data",
        errors: error.flatten().fieldErrors,
      });
    }
    res.status(400).json({ success: false, message: error.message || "Failed to create funding record" });
  }
});

export default router;
