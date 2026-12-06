// Owner: auth & roles workstream.
// TODO: replace the stand-in user with the real session user once sign-in is ready.
import type { NextFunction, Request, Response } from "express";

export interface AuthedRequest extends Request {
  user?: { id: string; email: string };
}

export function authMiddleware(req: AuthedRequest, _res: Response, next: NextFunction) {
  // Stand-in user from prisma/seed.ts so the board can be built before auth exists.
  req.user = { id: "dev-user", email: "dev@taskboard.local" };
  next();
}

// TODO: requireRole("MEMBER") etc. — checks Membership.role for the board's workspace.
