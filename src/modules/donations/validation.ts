import { z } from "zod";
import { BLOOD_GROUPS, DONATION_STATUSES } from "../../constants/index.js";

export const createDonationSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(150),
  description: z.string().trim().max(1000).optional().default(""),
  bloodGroup: z
    .string()
    .refine((value) => BLOOD_GROUPS.includes(value as any), "Invalid blood group"),
  unitsNeeded: z.coerce.number().int().min(1).max(50).default(1),
  district: z.string().trim().min(1, "District is required").max(80),
  upazila: z.string().trim().min(1, "Upazila is required").max(80),
  location: z.string().trim().max(200).optional(),
});

export const updateDonationSchema = createDonationSchema.partial().extend({
  status: z
    .string()
    .refine((value) => DONATION_STATUSES.includes(value as any), "Invalid status")
    .optional(),
});
