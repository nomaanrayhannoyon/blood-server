import { NextFunction, Request, Response } from "express";
import { verifyAuth } from "better-auth/express";

// Role-based access middleware
export function requireRole(...allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Better Auth attaches user to request via session
      const user = (req as any).user || req.session?.user;
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized - no user session",
        });
      }
      
      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: `Forbidden - requires one of: ${allowedRoles.join(", ")}`,
        });
      }
      
      if (user.isBlocked) {
        return res.status(403).json({
          success: false,
          message: "Account is blocked",
        });
      }
      
      next();
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || "Authentication error",
      });
    }
  };
}

// Blocked user check middleware
export function blockCheck() {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user || req.session?.user;
    
    if (user?.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Please contact support.",
      });
    }
    
    next();
  };
}

// Error response handler
export function errorHandler() {
  return (err: any, req: Request, res: Response, next: NextFunction) => {
    console.error("Middleware error:", err);
    const status = err.statusCode || 500;
    res.status(status).json({
      success: false,
      message: err.message || "Internal Server Error",
    });
  };
}