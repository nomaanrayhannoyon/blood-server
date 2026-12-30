import { Router } from "express";
import { authenticateToken, blockCheck } from "../../middleware/auth.js";

const router = Router();

// Uploads an avatar to ImageBB and returns the public URL.
// Requires IMAGEBB_API_KEY in server/.env.
router.post("/avatar", authenticateToken, blockCheck(), async (req, res) => {
  try {
    const apiKey = process.env.IMAGEBB_API_KEY;
    if (!apiKey || apiKey.includes("your_imagebb")) {
      return res.status(503).json({
        success: false,
        message: "IMAGEBB_API_KEY is not configured on the server",
      });
    }

    const raw = typeof req.body?.image === "string" ? req.body.image : "";
    if (!raw) {
      return res.status(400).json({ success: false, message: "No image provided" });
    }

    // Strip data URL prefix if present
    const base64 = raw.includes(",") ? raw.slice(raw.indexOf(",") + 1) : raw;
    if (Buffer.byteLength(base64, "base64") > 5 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: "Image must be smaller than 5MB" });
    }

    const body = new URLSearchParams({ image: base64 });
    const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    const data = await response.json();
    if (!response.ok || !data?.data?.url) {
      return res.status(502).json({
        success: false,
        message: data?.error?.message || "ImageBB upload failed. Please try again.",
      });
    }

    res.json({ success: true, url: data.data.url, deleteUrl: data.data.delete_url });
  } catch (error: any) {
    void error;
    res.status(502).json({
      success: false,
      message: "Unable to reach ImageBB. Please try again later.",
    });
  }
});

export default router;