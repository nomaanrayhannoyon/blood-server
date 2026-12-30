import jwt from "jsonwebtoken";

export interface TokenPayload {
  userId: string;
  role: "admin" | "donor" | "volunteer";
  isBlocked: boolean;
}

export const JWT_SECRET =
  process.env.JWT_SECRET || "vitaldrop-jwt-secret-change-in-production";
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
export const COOKIE_NAME = "auth_token";
export const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as any });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
}
