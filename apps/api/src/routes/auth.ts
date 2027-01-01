// C. Gorski  12/31/26:  PR#11: Added Google sign-in and callback, saves the user
// C. Gorski  1/1/27:  PR#13: Added session cookie, state check, /auth/me and logout
// Owner: auth & roles workstream.
import { Router } from "express";
import { asyncHandler, HttpError } from "../http.js";
import { prisma } from "../db.js";
import { randomUUID } from "node:crypto";

export const authRouter = Router();

// TODO: error if OAuth settings are missing, secure cookies on AWS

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
  const state = randomUUID(); // new: a random ticket
  // Temporary cookie, only used to verify the Google sign-in.
  res.cookie("oauth_state", state, { // new: copy 1, in the browser
    signed: true,
    httpOnly: true,
    sameSite: "lax",
    maxAge: 10 * 60 * 1000, // 10 minutes
  });

  const params = new URLSearchParams({
    client_id: process.env.OAUTH_CLIENT_ID ?? "",
    redirect_uri: process.env.OAUTH_REDIRECT_URI ?? "",
    scope: "openid email profile",
    response_type: "code",
    state, // new: copy 2, in the link to Google
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});
authRouter.get("/google/callback", asyncHandler(async (req, res) => {
  if (typeof req.query.code !== "string") {
    throw new HttpError(400, "VALIDATION_FAILED", "Missing sign-in code");
  }

  if (typeof req.query.state !== "string" || req.query.state !== req.signedCookies.oauth_state) {
    throw new HttpError(400, "VALIDATION_FAILED", "Sign-in expired, please try again");
  }
  res.clearCookie("oauth_state");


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
  // Keeps the user signed in for 7 days.
  res.cookie("session", user.id, {
    signed: true,
    httpOnly: true,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
  res.redirect(process.env.WEB_URL ?? "http://localhost:5173");
}));