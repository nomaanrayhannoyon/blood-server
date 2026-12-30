import Stripe from "stripe";
import { z } from "zod";
import { PaymentRecordModel } from "../auth/db.js";
import { createFundingFromPayment } from "../funding/utils.js";

let stripeClient: Stripe | null = null;

function isStripeConfigured() {
  const key = process.env.STRIPE_SECRET_KEY;
  return Boolean(key && key.startsWith("sk_") && !key.includes("your_stripe"));
}

export function getStripe(): Stripe {
  if (!isStripeConfigured()) {
    throw new Error(
      "STRIPE_SECRET_KEY is not configured. Set a valid Stripe secret key in server/.env"
    );
  }
  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2023-10-16",
    });
  }
  return stripeClient;
}

const checkoutSchema = z.object({
  amount: z.coerce.number().int().min(1, "Minimum contribution is $1").max(100000),
  metadata: z.record(z.string()).optional(),
});

export async function createCheckoutSession(
  rawAmount: unknown,
  metadata: Record<string, string> = {},
  userId: string
) {
  const { amount } = checkoutSchema.parse({ amount: rawAmount, metadata });
  const stripe = getStripe();
  const cleanMetadata: Record<string, string> = {
    userId,
    description: String(metadata.description || "VitalDrop Blood Donation Support").slice(0, 400),
  };

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: "VitalDrop Blood Donation Support",
            description: cleanMetadata.description,
          },
          unit_amount: amount * 100,
        },
        quantity: 1,
      },
    ],
    mode: "payment",
    client_reference_id: userId,
    metadata: cleanMetadata,
    success_url: `${process.env.STRIPE_SUCCESS_URL || "http://localhost:3000/payment-success"}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: process.env.STRIPE_CANCEL_URL || "http://localhost:3000/payment-cancelled",
  });

  // Reserve the session ID so duplicate submissions or webhooks cannot create
  // duplicate payment records.
  await PaymentRecordModel.findOneAndUpdate(
    { stripePaymentId: session.id },
    {
      $setOnInsert: {
        userId,
        amount,
        stripePaymentId: session.id,
        stripeSessionId: session.id,
        description: cleanMetadata.description,
        status: "pending",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return { sessionId: session.id, url: session.url };
}

// Server-side verification: Stripe is the source of truth, never the frontend.
export async function verifyPayment(sessionId: string, userId: string) {
  if (!sessionId || typeof sessionId !== "string") {
    throw new Error("Invalid session ID");
  }
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.metadata?.userId && session.metadata.userId !== userId) {
    throw new Error("Payment does not belong to the authenticated user");
  }

  const status = session.payment_status === "paid" ? "succeeded" : "pending";
  const amount = session.amount_total ? Math.round(session.amount_total / 100) : 0;
  const description = session.metadata?.description;

  const payment = await PaymentRecordModel.findOneAndUpdate(
    { stripePaymentId: sessionId },
    {
      $set: { status, amount, description, stripeSessionId: sessionId },
      $setOnInsert: { userId, stripePaymentId: sessionId },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  if (status === "succeeded") {
    await createFundingFromPayment({
      stripeSessionId: sessionId,
      userId: payment.userId ? String(payment.userId) : userId,
      amount,
      description,
    });
  }

  return { payment };
}

export async function getPaymentHistory(userId: string) {
  return await PaymentRecordModel.find({ userId }).sort({ createdAt: -1 }).limit(100);
}

export async function handleStripeWebhook(rawBody: Buffer, signature: string) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || secret.includes("your_webhook_secret")) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not configured");
  }
  const stripe = getStripe();
  const event = stripe.webhooks.constructEvent(rawBody, signature, secret);

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object as Stripe.Checkout.Session;
    const status = session.payment_status === "paid" ? "succeeded" : "pending";
    const amount = session.amount_total ? Math.round(session.amount_total / 100) : 0;
    const userId = session.metadata?.userId || session.client_reference_id;

    const payment = await PaymentRecordModel.findOneAndUpdate(
      { stripePaymentId: session.id },
      {
        $set: { status, amount, description: session.metadata?.description },
        $setOnInsert: {
          userId: userId || undefined,
          stripePaymentId: session.id,
          stripeSessionId: session.id,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    if (status === "succeeded") {
      await createFundingFromPayment({
        stripeSessionId: session.id,
        userId: payment.userId ? String(payment.userId) : undefined,
        amount,
        description: session.metadata?.description,
      });
    }

    return { received: true, paymentId: String(payment._id), status };
  }

  if (
    event.type === "checkout.session.expired" ||
    event.type === "checkout.session.async_payment_failed" ||
    event.type === "payment_intent.payment_failed"
  ) {
    const id = event.data.object.id;
    await PaymentRecordModel.updateOne({ stripePaymentId: id }, { $set: { status: "failed" } });
    return { received: true, status: "failed" };
  }

  return { received: true, event: event.type };
}
