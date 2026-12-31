// C. Gorski  12/31/26:  PR#11: Added Google sign-in and callback, saves the user
// Owner: auth & roles workstream.
import { Router } from "express";
import { asyncHandler, HttpError } from "../http.js";
import { prisma } from "../db.js";

export const authRouter = Router();

// TODO: session cookie, state check, error if OAuth settings are missing, logout, GET /auth/me

authRouter.get("/me", asyncHandler(async (req, res) => {
  if (typeof req.signedCookies.session !== "string") {
    throw new HttpError(401, "UNAUTHENTICATED", "Not signed in");
  }

  const user = await prisma.user.findUnique({
    where: { id: req.signedCookies.session },
  });
  if (!user) throw new HttpError(401, "UNAUTHENTICATED", "Not signed in");

  res.json({ id: user.id, email: user.email, name: user.name });
}));

authRouter.post("/logout", (_req, res) => {
  res.clearCookie("session");
  res.status(204).end();
});

authRouter.get("/google", (_req, res) => {
  const params = new URLSearchParams({
    client_id: process.env.OAUTH_CLIENT_ID ?? "",
    redirect_uri: process.env.OAUTH_REDIRECT_URI ?? "",
    scope: "openid email profile",
    response_type: "code",
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

authRouter.get("/google/callback", asyncHandler(async (req, res) => {
  if (typeof req.query.code !== "string") {
    throw new HttpError(400, "VALIDATION_FAILED", "Missing sign-in code");
  }
  const tokenParams = new URLSearchParams({
    code: req.query.code,
    client_id: process.env.OAUTH_CLIENT_ID ?? "",
    client_secret: process.env.OAUTH_CLIENT_SECRET ?? "",
    redirect_uri: process.env.OAUTH_REDIRECT_URI ?? "",
    grant_type: "authorization_code",
  });

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: tokenParams,
  });
  if (!tokenResponse.ok) {
    throw new HttpError(401, "UNAUTHENTICATED", "Google sign-in failed");
  }

  const tokenData = await tokenResponse.json();

  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!profileResponse.ok) {
    throw new HttpError(401, "UNAUTHENTICATED", "Google sign-in failed");
  }

  const profile = await profileResponse.json();

  if (!profile.email_verified) {
    throw new HttpError(401, "UNAUTHENTICATED", "Google email is not verified");
  }

  const user = await prisma.user.upsert({
    where: { email: profile.email },
    update: { name: profile.name },
    create: { email: profile.email, name: profile.name },
  });
  res.cookie("session", user.id, {
  signed: true,
  httpOnly: true,
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
});
res.redirect(process.env.WEB_URL ?? "http://localhost:5173");
}));