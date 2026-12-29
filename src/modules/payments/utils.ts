import Stripe from "stripe";
import { PaymentRecordModel } from "../auth/db";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2023-10-16",
});

// Create Stripe checkout session
export async function createCheckoutSession(amount: number, metadata: Record<string, string>) {
  const session = await stripe.checkout.create({
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: "VitalDrop Blood Donation",
          },
          unit_amount: amount * 100, // Stripe expects amount in cents
        },
      },
    ],
    mode: "payment",
    amount_subtotal: amount * 100,
    metadata: metadata,
    success_url: `${process.env.STRIPE_SUCCESS_URL || "http://localhost:3000"}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.STRIPE_CANCEL_URL || "http://localhost:3000"}/payment-cancelled`,
  });

  return { sessionId: session.id, url: session.url };
}

// Verify payment status
export async function verifyPayment(paymentId: string) {
  const payment = await PaymentRecordModel.findOne({ stripePaymentId: paymentId });
  
  if (!payment) {
    // Check if it's a new payment
    const session = await stripe.checkout.sessions.retrieve(paymentId);
    
    const newPayment = new PaymentRecordModel({
      userId: session.metadata?.userId || "",
      amount: session.amount_total ? Math.round(session.amount_total / 100) : 0,
      stripePaymentId: paymentId,
      status: session.payment_status === "paid" ? "succeeded" : "failed",
    });
    
    await newPayment.save();
    
    return { payment: newPayment };
  }
  
  return { payment };
}

// Get payment history
export async function getPaymentHistory() {
  return await PaymentRecordModel.find()
    .sort({ createdAt: -1 })
    .limit(50);
}

// Stripe Webhook Handler
export async function handleStripeWebhook(rawBody: Buffer, signature: string) {
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return { success: false, error: "Webhook signature verification failed" };
  }
  
  // Handle the checkout.session.completed event
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    
    // Find or create payment record
    let payment = await PaymentRecordModel.findOne({ stripePaymentId: session.id });
    
    if (!payment) {
      payment = new PaymentRecordModel({
        userId: session.metadata?.userId || "",
        amount: session.amount_total ? Math.round(session.amount_total / 100) : 0,
        stripePaymentId: session.id,
        status: session.payment_status === "paid" ? "succeeded" : "failed",
      });
    }
    
    // Update payment status
    payment.status = session.payment_status === "paid" ? "succeeded" : "failed";
    await payment.save();
    
    // Create or update funding record if metadata includes funding info
    if (session.metadata?.fundingRecordId) {
      const fundingRecord = await FundingRecordModel.findByIdAndUpdate(
        session.metadata.fundingRecordId,
        { status: payment.status === "succeeded" ? "completed" : "failed" },
        { new: true }
      );
    }
    
    return { success: true, payment };
  }
  
  // Handle the payment_intent.succeeded event
  if (event.type === "payment_intent.succeeded") {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    
    let payment = await PaymentRecordModel.findOne({ stripePaymentId: paymentIntent.id });
    
    if (!payment) {
      payment = new PaymentRecordModel({
        userId: "",
        amount: paymentIntent.amount ? Math.round(paymentIntent.amount / 100) : 0,
        stripePaymentId: paymentIntent.id,
        status: "succeeded",
      });
    }
    
    await payment.save();
    
    return { success: true, payment };
  }
  
  // Handle the payment_intent.payment_failed event
  if (event.type === "payment_intent.payment_failed") {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    
    let payment = await PaymentRecordModel.findOne({ stripePaymentId: paymentIntent.id });
    
    if (!payment) {
      payment = new PaymentRecordModel({
        userId: "",
        amount: paymentIntent.amount ? Math.round(paymentIntent.amount / 100) : 0,
        stripePaymentId: paymentIntent.id,
        status: "failed",
      });
    }
    
    await payment.save();
    
    return { success: true, payment };
  }
  
  return { success: true, event };
}