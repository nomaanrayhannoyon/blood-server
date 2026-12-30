import { z } from "zod";
import { BLOOD_GROUPS, DONATION_STATUSES } from "../../constants/index.js";
import {
  BANGLADESH_DISTRICTS,
  isValidLocationPair,
  normalizeDistrict,
} from "../../constants/locations.js";

const districtField = z
  .string()
  .trim()
  .min(1, "District is required")
  .refine((value) => BANGLADESH_DISTRICTS.includes(normalizeDistrict(value)), {
    message: "Select a valid Bangladesh district",
  })
  .transform(normalizeDistrict);

export const createDonationSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(150),
    description: z.string().trim().max(1000).optional().default(""),
    bloodGroup: z
      .string()
      .refine((value) => BLOOD_GROUPS.includes(value as any), "Invalid blood group"),
    unitsNeeded: z.coerce.number().int().min(1).max(50).default(1),
    district: districtField,
    upazila: z.string().trim().min(1, "Upazila is required").max(80),
    location: z.string().trim().max(200).optional(),
  })
  .refine((data) => isValidLocationPair(data.district, data.upazila), {
    message: "Selected upazila does not belong to the selected district",
    path: ["upazila"],
  });

export const updateDonationSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().max(1000).optional(),
    bloodGroup: z
      .string()
      .refine((value) => BLOOD_GROUPS.includes(value as any), "Invalid blood group")
      .optional(),
    unitsNeeded: z.coerce.number().int().min(1).max(50).optional(),
    district: districtField.optional(),
    upazila: z.string().trim().min(1).max(80).optional(),
    location: z.string().trim().max(200).optional(),
    status: z
      .string()
      .refine((value) => DONATION_STATUSES.includes(value as any), "Invalid status")
      .optional(),
  })
  .refine(
    (data) => !data.district || !data.upazila || isValidLocationPair(data.district, data.upazila),
    { message: "Selected upazila does not belong to the selected district", path: ["upazila"] }
  );
