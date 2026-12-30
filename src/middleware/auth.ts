import { NextFunction, Request, Response } from "express";
import { UserModel } from "../modules/auth/db.js";
import { COOKIE_NAME, verifyToken } from "../modules/auth/tokens.js";

export interface AuthenticatedUser {
  userId: string;
  role: "admin" | "donor" | "volunteer";
  isBlocked: boolean;
}

// Load the current DB user from the httpOnly JWT cookie so role/block changes
// take effect immediately instead of waiting for the token to expire.
export async function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[COOKIE_NAME] || extractBearer(req);

  if (!token) {
    res.status(401).json({ success: false, message: "Access denied. No token provided." });
    return;
  }

  try {
    const decoded = verifyToken(token);
    const user = await UserModel.findById(decoded.userId).select("role isBlocked");

    if (!user) {
      res.status(401).json({ success: false, message: "Invalid or expired token." });
      return;
    }

    req.user = {
      userId: String(user._id),
      role: user.role as AuthenticatedUser["role"],
      isBlocked: Boolean(user.isBlocked),
    };
    next();
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired token." });
  }
}

// Populates req.user when a valid token is present, but never blocks the request.
export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[COOKIE_NAME] || extractBearer(req);
  if (token) {
    try {
      const decoded = verifyToken(token);
      const user = await UserModel.findById(decoded.userId).select("role isBlocked");
      if (user) {
        req.user = {
          userId: String(user._id),
          role: user.role as AuthenticatedUser["role"],
          isBlocked: Boolean(user.isBlocked),
        };
      }
    } catch {
      // Ignore invalid tokens on public routes
    }
  }
  next();
}

function extractBearer(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    return header.slice(7);
  }
  return undefined;
}

export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthenticated" });
      return;
    }
    if (req.user.isBlocked) {
      res.status(403).json({ success: false, message: "Your account has been blocked. Please contact support." });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Forbidden. Requires role: ${allowedRoles.join(", ")}`,
      });
      return;
    }
    next();
  };
}

export function blockCheck() {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.user?.isBlocked) {
      res.status(403).json({
        success: false,
        message: "Your account has been blocked. Please contact support.",
      });
      return;
    }
    next();
  };
}

export function errorHandler() {
  return (err: any, _req: Request, res: Response, _next: NextFunction): void => {
    console.error("Middleware error:", err);
    const status = err.statusCode || err.status || 500;
    res.status(status).json({
      success: false,
      message: err.message || "Internal Server Error",
    });
  };
}
