import { betterAuth } from "better-auth";
import { db } from "./db";

export const auth = betterAuth({
  database: {
    type: "mongoose",
    users: db.models?.User || db.model("User", new mongoose.Schema({
      name: String,
      email: { type: String, unique: true },
      password: String,
      bloodGroup: String,
      district: String,
      upazila: String,
      avatar: String,
      role: { type: String, default: "donor" },
      isBlocked: { type: Boolean, default: false },
    })),
  },
  emailAndPassword: {
    enabled: true,
  },
});

// Helper functions
export async function login(data: { email: string; password: string }) {
  return await auth.authenticate(data);
}

export async function register(data: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}) {
  // Validate passwords match
  if (data.password !== data.confirmPassword) {
    throw new Error("Passwords do not match");
  }

  // Create user with Donor role by default
  const result = await auth.signup({
    email: data.email,
    password: data.password,
    additionalFields: {
      name: data.fullName,
      bloodGroup: data.bloodGroup,
      district: data.district,
      upazila: data.upazila,
      role: "donor" as const,
    },
  });

  return result;
}

export async function getCurrentUser() {
  const session = await auth.getUserSession();
  if (!session?.user) {
    throw new Error("No active session");
  }
  return { user: session.user };
}

export async function logout() {
  await auth.signOut();
}