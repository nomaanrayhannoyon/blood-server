import bcrypt from "bcryptjs";
import { UserModel } from "./db.js";
import { signToken } from "./tokens.js";
import { loginSchema, registerSchema } from "./validation.js";
import type { z } from "zod";

export function sanitizeUser(user: any) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    bloodGroup: user.bloodGroup,
    district: user.district,
    upazila: user.upazila,
    role: user.role,
    isBlocked: Boolean(user.isBlocked),
    createdAt: user.createdAt,
  };
}

export async function register(input: z.infer<typeof registerSchema>) {
  const data = registerSchema.parse(input);
  const existing = await UserModel.findOne({ email: data.email });
  if (existing) {
    throw new ValidationError("User already exists with this email", 409);
  }

  const hashedPassword = await bcrypt.hash(data.password, 10);
  const user = await UserModel.create({
    name: data.fullName,
    email: data.email,
    password: hashedPassword,
    bloodGroup: data.bloodGroup,
    district: data.district,
    upazila: data.upazila,
    avatar: data.avatar || data.avatarUrl,
    role: "donor",
    isBlocked: false,
  });

  const token = signToken({
    userId: String(user._id),
    role: user.role as "donor",
    isBlocked: false,
  });

  return { user: sanitizeUser(user), token };
}

export async function login(input: z.infer<typeof loginSchema>) {
  const data = loginSchema.parse(input);
  const user = await UserModel.findOne({ email: data.email }).select("+password");
  if (!user) {
    throw new ValidationError("Invalid email or password", 401);
  }

  const valid = await bcrypt.compare(data.password, user.password);
  if (!valid) {
    throw new ValidationError("Invalid email or password", 401);
  }

  if (user.isBlocked) {
    throw new ValidationError("Your account has been blocked. Please contact support.", 403);
  }

  const token = signToken({
    userId: String(user._id),
    role: user.role as "admin" | "donor" | "volunteer",
    isBlocked: Boolean(user.isBlocked),
  });

  return { user: sanitizeUser(user), token };
}

export class ValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "ValidationError";
    this.statusCode = statusCode;
  }
}
