import { z } from "zod";
import { BLOOD_GROUPS } from "../../constants/index.js";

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
    district: z.string().trim().max(80).optional(),
    upazila: z.string().trim().max(80).optional(),
    avatar: z.string().trim().max(500).optional(),
    avatarUrl: z.string().trim().max(500).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  bloodGroup: z
    .string()
    .refine((value) => BLOOD_GROUPS.includes(value as any), "Invalid blood group")
    .optional(),
  district: z.string().trim().max(80).optional(),
  upazila: z.string().trim().max(80).optional(),
  avatar: z.string().trim().max(500).optional(),
});
