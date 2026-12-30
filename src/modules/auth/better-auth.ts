import { MongoClient } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

// Official Better Auth MongoDB adapter (separate from the primary JWT cookie auth).
// Mounted at /api/better-auth/* so Better Auth sessions/accounts are available
// alongside the application's JWT-based authentication.
const client = new MongoClient(
  process.env.MONGODB_URI || "mongodb://localhost:27017/vitaldrop"
);
const database = client.db();

export const auth = betterAuth({
  database: mongodbAdapter(database as any, { transaction: false }),
  secret: process.env.BETTER_AUTH_SECRET || process.env.JWT_SECRET || "vitaldrop-better-auth-secret",
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      bloodGroup: { type: "string", required: false },
      district: { type: "string", required: false },
      upazila: { type: "string", required: false },
      avatar: { type: "string", required: false },
      role: { type: "string", required: false, defaultValue: "donor" },
      isBlocked: { type: "boolean", required: false, defaultValue: false },
    },
  },
});
