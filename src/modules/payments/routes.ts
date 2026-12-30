import { Router, Request, Response } from "express";
import { ZodError } from "zod";
import { authenticateToken, blockCheck } from "../../middleware/auth.js";
import {
  createCheckoutSession,
  getPaymentHistory,
  handleStripeWebhook,
  verifyPayment,
} from "./utils.js";

// Webhook must be mounted BEFORE authentication middleware (Stripe signs requests itself).
export const webhookRouter = Router();
webhookRouter.post("/", async (req: Request, res: Response) => {
  try {
    const signature = req.headers["stripe-signature"] as string;
    if (!signature) {
      return res.status(400).json({ success: false, message: "Stripe signature header is missing" });
    }
    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
    const result = await handleStripeWebhook(rawBody, signature);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Webhook handler failed",
    });
  }
});

const router = Router();

// POST: Create Stripe checkout session (authenticated user)
router.post("/checkout", authenticateToken, blockCheck(), async (req: Request, res: Response) => {
  try {
    const session = await createCheckoutSession(
      req.body.amount,
      req.body.metadata || {},
      req.user!.userId
    );
    res.json({ success: true, sessionId: session.sessionId, url: session.url });
  } catch (error: any) {
    handlePaymentError(res, error, "Failed to create checkout session");
  }
});

// GET: Verify payment status directly with Stripe
router.get("/verify/:paymentId", authenticateToken, async (req: Request, res: Response) => {
  try {
    const result = await verifyPayment(req.params.paymentId, req.user!.userId);
    res.json({ success: true, payment: result.payment });
  } catch (error: any) {
    handlePaymentError(res, error, "Payment verification failed");
  }
});

// GET: Authenticated user's payment history
router.get("/history", authenticateToken, async (req: Request, res: Response) => {
  try {
    const history = await getPaymentHistory(req.user!.userId);
    res.json({ success: true, history });
  } catch (error: any) {
    handlePaymentError(res, error, "Failed to fetch payment history", 500);
  }
});

export default router;

function handlePaymentError(res: Response, error: any, fallback: string, defaultStatus = 400) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: error.issues[0]?.message || fallback,
      errors: error.flatten().fieldErrors,
    });
  }
  const missingConfig =
    String(error.message).includes("STRIPE_") || String(error.message).includes("not configured");
  return res.status(missingConfig ? 503 : error.statusCode || defaultStatus).json({
    success: false,
    message: error.message || fallback,
  });
}
