// Owner: auth & roles workstream.
// TODO: replace the stand-in user with the real session user once sign-in is ready.
import type { NextFunction, Request, Response } from "express";

export interface AuthedRequest extends Request {
  user?: { id: string; email: string };
}

export function authMiddleware(req: AuthedRequest, _res: Response, next: NextFunction) {
  // Stand-in user: must match DEV_USER_ID in prisma/seed.ts so it points at a real row.
  req.user = { id: "00000000-0000-4000-8000-000000000001", email: "dev@taskboard.local" };
  next();
}

// TODO: requireRole("MEMBER") etc. — checks Membership.role for the board's workspace.
