import { FundingRecordModel } from "../auth/db.js";
import { z } from "zod";

export const fundingSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(150),
  description: z.string().trim().max(1000).optional(),
  amount: z.coerce.number().positive("Amount must be positive").max(1000000),
});

export async function getFundingRecords(page = 1, limit = 50) {
  const p = Math.max(1, Number(page) || 1);
  const l = Math.min(100, Math.max(1, Number(limit) || 50));
  const [records, total] = await Promise.all([
    FundingRecordModel.find()
      .sort({ createdAt: -1 })
      .skip((p - 1) * l)
      .limit(l),
    FundingRecordModel.countDocuments(),
  ]);
  return { records, total, page: p, limit: l, totalPages: Math.ceil(total / l) };
}

export async function createFundingRecord(
  input: z.infer<typeof fundingSchema>,
  donorId?: string
) {
  const data = fundingSchema.parse(input);
  return await FundingRecordModel.create({ ...data, donorId });
}

// Called only by verified Stripe webhook / server-side verification.
// Idempotent: a funding record is created at most once per Stripe session.
export async function createFundingFromPayment(params: {
  stripeSessionId: string;
  userId?: string;
  amount: number;
  description?: string;
}) {
  return await FundingRecordModel.findOneAndUpdate(
    { stripeSessionId: params.stripeSessionId },
    {
      $setOnInsert: {
        title: params.description || "VitalDrop Blood Donation Support",
        description: params.description || "Stripe contribution to VitalDrop",
        amount: params.amount,
        donorId: params.userId || undefined,
        stripeSessionId: params.stripeSessionId,
        status: "completed",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}
