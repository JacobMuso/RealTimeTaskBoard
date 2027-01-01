// C. Gorski  1/1/27:  PR#14: Replaced the stand-in user with the signed-in user
// Owner: auth & roles workstream.
import type { Request } from "express";
import { prisma } from "../db.js";
import { asyncHandler, HttpError } from "../http.js";

export interface AuthedRequest extends Request {
  user?: { id: string; email: string };
}

export const authMiddleware = asyncHandler(async (req: AuthedRequest, _res, next) => {
  if (typeof req.signedCookies.session !== "string") {
    throw new HttpError(401, "UNAUTHENTICATED", "Not signed in");
  }
  const user = await prisma.user.findUnique({
    where: { id: req.signedCookies.session },
  });
  if (!user) throw new HttpError(401, "UNAUTHENTICATED", "Not signed in");

  req.user = { id: user.id, email: user.email};
  next();
});

// TODO: requireRole("MEMBER") etc. — checks Membership.role for the board's workspace.