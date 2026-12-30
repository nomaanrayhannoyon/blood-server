import { Router } from "express";
import { clearChatHistory, getChatHistory, sendMessage } from "./utils.js";

const router = Router();

const sessionKey = (req: any) =>
  req.user?.userId || req.headers["x-chat-session"] || req.ip || "guest";

router.post("/message", async (req, res) => {
  try {
    const result = await sendMessage(req.body?.content, String(sessionKey(req)));
    res.json({ success: true, message: result.message });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to send chatbot message",
    });
  }
});

router.get("/history", async (req, res) => {
  try {
    const history = await getChatHistory(String(sessionKey(req)));
    res.json({ success: true, history });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch chat history" });
  }
});

router.delete("/history", (req, res) => {
  clearChatHistory(String(sessionKey(req)));
  res.json({ success: true, message: "Chat history cleared" });
});

export default router;
