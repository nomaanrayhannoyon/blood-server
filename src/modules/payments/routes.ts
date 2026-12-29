import { Router, Request, Response } from "express";
import { 
  createCheckoutSession, 
  verifyPayment, 
  getPaymentHistory,
  handleStripeWebhook 
} from "../utils/payments-utils";

const router = Router();

// POST: Create Stripe checkout session
router.post("/checkout", async (req: Request, res: Response) => {
  try {
    const { amount, metadata } = req.body;
    const session = await createCheckoutSession(amount, metadata);
    res.json({
      success: true,
      sessionId: session.sessionId,
      url: session.url,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to create checkout session",
    });
  }
});

// GET: Verify payment status
router.get("/verify/:paymentId", async (req: Request, res: Response) => {
  try {
    const result = await verifyPayment(req.params.paymentId);
    res.json({
      success: true,
      payment: result.payment,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Payment verification failed",
    });
  }
});

// GET: Get payment history
router.get("/history", async (req: Request, res: Response) => {
  try {
    const history = await getPaymentHistory();
    res.json({
      success: true,
      history,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch payment history",
    });
  }
});

// POST: Stripe webhook endpoint
router.post("/webhook", async (req: Request, res: Response) => {
  try {
    const rawBody = req.rawBody || Buffer.from(req.body);
    const signature = req.headers["stripe-signature"] as string;
    
    if (!signature) {
      return res.status(400).json({
        success: false,
        message: "Stripe signature header is missing",
      });
    }
    
    const result = await handleStripeWebhook(rawBody, signature);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Webhook handler failed",
    });
  }
});

export default router;