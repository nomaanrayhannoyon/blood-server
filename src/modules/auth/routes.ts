import { Router } from "express";
import { ZodError } from "zod";
import { authenticateToken } from "../../middleware/auth.js";
import { UserModel } from "./db.js";
import { COOKIE_NAME, COOKIE_MAX_AGE } from "./tokens.js";
import { login, register, sanitizeUser, ValidationError } from "./utils.js";

const router = Router();

const setAuthCookie = (res: any, token: string) => {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
};

router.post("/register", async (req, res) => {
  try {
    const result = await register(req.body);
    setAuthCookie(res, result.token);
    res.status(201).json({ success: true, user: result.user, token: result.token });
  } catch (error: any) {
    handleAuthError(res, error, "Registration failed");
  }
});

router.post("/login", async (req, res) => {
  try {
    const result = await login(req.body);
    setAuthCookie(res, result.token);
    res.json({ success: true, user: result.user, token: result.token });
  } catch (error: any) {
    handleAuthError(res, error, "Login failed");
  }
});

router.get("/me", authenticateToken, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user!.userId).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.json({ success: true, user: sanitizeUser(user) });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch user" });
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.json({ success: true, message: "Logged out successfully" });
});

function handleAuthError(res: any, error: any, fallback: string) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: error.issues[0]?.message || fallback,
      errors: error.flatten().fieldErrors,
    });
  }
  const status = error instanceof ValidationError ? error.statusCode : 500;
  return res.status(status).json({
    success: false,
    message: error.message || fallback,
  });
}

export default router;
