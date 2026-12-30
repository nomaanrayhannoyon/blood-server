import { z } from "zod";
import { BLOOD_GROUPS } from "../../constants/index.js";
import {
  BANGLADESH_DISTRICTS,
  getUpazilasForDistrict,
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

const upazilaField = z.string().trim().min(1, "Upazila is required");

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    password: z.string().min(6, "Password must be at least 6 characters").max(128),
    confirmPassword: z.string(),
    bloodGroup: z
      .string()
      .refine((value) => BLOOD_GROUPS.includes(value as any), "Invalid blood group")
      .optional(),
    district: districtField.optional(),
    upazila: upazilaField.optional(),
    avatar: z.string().trim().max(500).optional(),
    avatarUrl: z.string().trim().max(500).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine(
    (data) => !data.district || !data.upazila || isValidLocationPair(data.district, data.upazila),
    { message: "Selected upazila does not belong to the selected district", path: ["upazila"] }
  );

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    bloodGroup: z
      .string()
      .refine((value) => BLOOD_GROUPS.includes(value as any), "Invalid blood group")
      .optional(),
    district: districtField.optional(),
    upazila: upazilaField.optional(),
    avatar: z.string().trim().max(500).optional(),
  })
  .refine(
    (data) => !data.district || !data.upazila || isValidLocationPair(data.district, data.upazila),
    { message: "Selected upazila does not belong to the selected district", path: ["upazila"] }
  );

export function assertUpazilaBelongsToDistrict(district?: string, upazila?: string) {
  if (district && upazila && !getUpazilasForDistrict(district).includes(upazila)) {
    throw new Error("Selected upazila does not belong to the selected district");
  }
}
