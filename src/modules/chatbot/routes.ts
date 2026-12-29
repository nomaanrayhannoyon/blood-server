import { Router } from "express";
import { sendMessage, getChatHistory } from "./utils";

const router = Router();

// POST: Send chatbot message
router.post("/message", async (req, res) => {
  try {
    const result = await sendMessage(req.body.content);
    res.json({
      success: true,
      message: result.message,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to send chatbot message",
    });
  }
});

// GET: Get chat history
router.get("/history", async (req, res) => {
  try {
    const history = await getChatHistory();
    res.json({
      success: true,
      history,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch chat history",
    });
  }
});

export default router;