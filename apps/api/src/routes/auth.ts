// C. Gorski  12/29/26:  PR#11: Added Google sign-in redirect
// Owner: auth & roles workstream.
import { Router } from "express";
import { asyncHandler, HttpError } from "../http.js";
import { prisma } from "../db.js";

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
    res.json(user); // temporary, the cookie comes next


}));