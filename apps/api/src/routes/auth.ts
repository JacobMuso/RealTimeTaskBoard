// C. Gorski  12/29/26:  PR#10: Added Google sign-in redirect
// Owner: auth & roles workstream.
import { Router } from "express";
import { asyncHandler, HttpError } from "../http.js";

export const authRouter = Router();

// TODO: OAuth sign-in (Google or GitHub), callback, logout, GET /auth/me
authRouter.get("/me", (_req, res) => res.status(501).json({ error: "Not implemented" }));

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
  res.send("Got a code"); // temporary, we replace this next
}));