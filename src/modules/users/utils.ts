import { UserModel } from "../auth/db.js";
import { sanitizeUser } from "../auth/utils.js";
import { profileUpdateSchema } from "../auth/validation.js";
import { ROLES } from "../../constants/index.js";
import type { z } from "zod";

export async function getAllUsers(options: {
  page?: number;
  limit?: number;
  role?: string;
  search?: string;
} = {}) {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
  const query: any = {};

  if (options.role && ROLES.includes(options.role as any)) query.role = options.role;
  if (options.search) {
    query.$or = [
      { name: { $regex: options.search, $options: "i" } },
      { email: { $regex: options.search, $options: "i" } },
      { district: { $regex: options.search, $options: "i" } },
    ];
  }

  const [users, total] = await Promise.all([
    UserModel.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    UserModel.countDocuments(query),
  ]);

  return { users: users.map(sanitizeUser), total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getUserById(id: string) {
  const user = await UserModel.findById(id).select("-password");
  if (!user) throw new Error("User not found");
  return sanitizeUser(user);
}

export async function updateUserBlockStatus(id: string, isBlocked: boolean) {
  if (typeof isBlocked !== "boolean") throw new Error("isBlocked must be a boolean");
  const user = await UserModel.findByIdAndUpdate(
    id,
    { isBlocked },
    { new: true, runValidators: true }
  ).select("-password");
  if (!user) throw new Error("User not found");
  return { user: sanitizeUser(user) };
}

export async function updateUserRole(id: string, role: string) {
  if (!ROLES.includes(role as any)) throw new Error("Invalid role");
  const user = await UserModel.findByIdAndUpdate(
    id,
    { role },
    { new: true, runValidators: true }
  ).select("-password");
  if (!user) throw new Error("User not found");
  return { user: sanitizeUser(user) };
}

export async function updateProfile(userId: string, input: z.infer<typeof profileUpdateSchema>) {
  const data = profileUpdateSchema.parse(input);
  const user = await UserModel.findByIdAndUpdate(userId, data, {
    new: true,
    runValidators: true,
  }).select("-password");
  if (!user) throw new Error("User not found");
  return { user: sanitizeUser(user) };
}
