import { Router } from "express";
import { 
  getAllDonationRequests, 
  getDonationRequestById, 
  createDonationRequest, 
  updateDonationRequest,
  deleteDonationRequest 
} from "./utils";

const router = Router();

// GET: Get all donation requests with filtering
router.get("/", async (req, res) => {
  try {
    const requests = await getAllDonationRequests({
      status: req.query.status as string,
      bloodGroup: req.query.bloodGroup as string,
      district: req.query.district as string,
    });
    res.json({
      success: true,
      requests,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch donation requests",
    });
  }
});

// GET: Get single donation request
router.get("/:id", async (req, res) => {
  try {
    const request = await getDonationRequestById(req.params.id);
    res.json({
      success: true,
      request,
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message || "Donation request not found",
    });
  }
});

// POST: Create new donation request (authenticated users)
router.post("/", async (req, res) => {
  try {
    const result = await createDonationRequest({
      ...req.body,
      createdBy: req.user?.id,
    });
    res.status(201).json({
      success: true,
      request: result.request,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to create donation request",
    });
  }
});

// PATCH: Update donation request
router.patch("/:id", async (req, res) => {
  try {
    const result = await updateDonationRequest(req.params.id, req.body);
    res.json({
      success: true,
      request: result.request,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update donation request",
    });
  }
});

// DELETE: Delete donation request
router.delete("/:id", async (req, res) => {
  try {
    await deleteDonationRequest(req.params.id);
    res.json({
      success: true,
      message: "Donation request deleted successfully",
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to delete donation request",
    });
  }
});

export default router;