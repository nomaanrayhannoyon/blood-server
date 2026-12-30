import { Router } from "express";
import { ZodError } from "zod";
import { optionalAuth, authenticateToken, blockCheck, requireRole } from "../../middleware/auth.js";
import { normalizeDistrict } from "../../constants/locations.js";
import {
  createDonationRequest,
  deleteDonationRequest,
  getAllDonationRequests,
  getDonationRequestById,
  updateDonationRequest,
} from "./utils.js";

const router = Router();

// Public browsing with filtering & pagination
router.get("/", optionalAuth, async (req, res) => {
  try {
    const result = await getAllDonationRequests({
      status: req.query.status as string,
      bloodGroup: req.query.bloodGroup as string,
      district: normalizeDistrict(req.query.district as string) || undefined,
      upazila: req.query.upazila as string,
      createdBy: req.query.createdBy as string,
      mine: req.query.mine === "true",
      userId: req.user?.userId,
      page: req.query.page as string,
      limit: req.query.limit as string,
    });
    res.json({ success: true, ...result });
  } catch (error: any) {
    handleDonationError(res, error, "Failed to fetch donation requests", 500);
  }
});

// Public detail view
router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const request = await getDonationRequestById(req.params.id);
    res.json({ success: true, request });
  } catch (error: any) {
    handleDonationError(res, error, "Donation request not found", 404);
  }
});

// Create request (authenticated, non-blocked)
router.post(
  "/",
  authenticateToken,
  blockCheck(),
  requireRole("donor", "volunteer", "admin"),
  async (req, res) => {
    try {
      const result = await createDonationRequest(req.body, req.user!.userId);
      res.status(201).json({ success: true, request: result.request });
    } catch (error: any) {
      handleDonationError(res, error, "Failed to create donation request");
    }
  }
);

// Update request fields or status with ownership/role rules
router.patch("/:id", authenticateToken, blockCheck(), async (req, res) => {
  try {
    const existing = await getDonationRequestById(req.params.id);
    const actor = req.user!;
    const isOwner = String(existing.createdBy?._id || existing.createdBy) === actor.userId;
    const isAssignedDonor = String(existing.donorId?._id || existing.donorId) === actor.userId;
    const isStaff = actor.role === "admin" || actor.role === "volunteer";
    const body = { ...req.body };

    // Non-staff can only update status, not request content
    if (!isStaff && Object.keys(body).some((key) => key !== "status")) {
      return res.status(403).json({ success: false, message: "Only the owner or staff can edit request details" });
    }
    if (isStaff || (isOwner && existing.status === "pending")) {
      // allowed to update content
    } else if (Object.keys(body).some((key) => key !== "status")) {
      return res.status(403).json({ success: false, message: "Only pending requests can be edited by their owner" });
    }

    if (body.status) {
      const target = body.status;
      if (
        actor.role !== "admin" &&
        (existing.status === "done" || existing.status === "canceled")
      ) {
        return res.status(403).json({
          success: false,
          message: "Completed or canceled requests cannot be modified",
        });
      }
      if (!isStaff) {
        const allowed: Record<string, string[]> = {
          pending: isOwner ? ["canceled"] : ["inProgress"],
          inProgress: isAssignedDonor ? ["done", "canceled"] : isOwner ? ["canceled"] : [],
          done: [],
          canceled: [],
        };
        const permitted = allowed[existing.status] || [];
        if (!permitted.includes(target)) {
          return res.status(403).json({
            success: false,
            message: `Cannot change status from ${existing.status} to ${target}`,
          });
        }
        if (target === "inProgress" && !isOwner && !existing.donorId) {
          body.donorId = actor.userId;
        }
      } else if (target === "inProgress" && !body.donorId && !existing.donorId && !isOwner) {
        body.donorId = actor.userId;
      }
    }

    const result = await updateDonationRequest(req.params.id, body);
    res.json({ success: true, request: result.request });
  } catch (error: any) {
    handleDonationError(res, error, "Failed to update donation request");
  }
});

// Delete request (owner of pending request or admin)
router.delete("/:id", authenticateToken, blockCheck(), async (req, res) => {
  try {
    const existing = await getDonationRequestById(req.params.id);
    const actor = req.user!;
    const isOwner = String(existing.createdBy?._id || existing.createdBy) === actor.userId;
    if (!(actor.role === "admin" || (isOwner && existing.status === "pending"))) {
      return res.status(403).json({ success: false, message: "You are not allowed to delete this request" });
    }
    await deleteDonationRequest(req.params.id);
    res.json({ success: true, message: "Donation request deleted successfully" });
  } catch (error: any) {
    handleDonationError(res, error, "Failed to delete donation request");
  }
});

function handleDonationError(res: any, error: any, fallback: string, defaultStatus = 400) {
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
