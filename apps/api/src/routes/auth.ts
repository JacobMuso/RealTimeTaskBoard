// Owner: auth & roles workstream.
import { Router } from "express";

export const authRouter = Router();

// TODO: OAuth sign-in (Google or GitHub), callback, logout, GET /auth/me
authRouter.get("/me", (_req, res) => res.status(501).json({ error: "Not implemented" }));
