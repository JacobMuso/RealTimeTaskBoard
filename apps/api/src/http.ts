// Shared HTTP helpers: a typed error class, request-body validation,
// async route wrapping and the error-handling middleware.
import { Prisma } from "@prisma/client";
import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express";
import type { ApiErrorBody } from "@taskboard/shared";
import type { z } from "zod";

/** Throw this from a route to send a specific status code and error body. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new HttpError(404, "NOT_FOUND", `${what} not found`);

/**
 * Validates a request body against a schema from @taskboard/shared.
 * Returns the parsed, typed value or throws a 400 listing every problem.
 */
export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HttpError(
      400,
      "VALIDATION_FAILED",
      "Request body is invalid",
      result.error.issues.map((issue) => ({ path: issue.path.map(String).join("."), message: issue.message })),
    );
  }
  return result.data;
}

/**
 * Express 4 does not catch errors from async route handlers: a rejected promise
 * would never reach the error middleware and the request would hang. Wrapping a
 * handler forwards any rejection to next(), which runs errorHandler below.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}

function send(res: Response, status: number, body: ApiErrorBody) {
  res.status(status).json(body);
}

/** Runs when no route matched the request. */
export const notFoundHandler: RequestHandler = (req, res) => {
  send(res, 404, { error: { code: "NOT_FOUND", message: `No route for ${req.method} ${req.path}` } });
};

/** Turns any error thrown in a route into the standard { error: { ... } } response. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    return send(res, err.status, { error: { code: err.code, message: err.message, details: err.details } });
  }

  // express.json() could not parse the body
  if (err?.type === "entity.parse.failed") {
    return send(res, 400, { error: { code: "INVALID_JSON", message: "Request body is not valid JSON" } });
  }

  // Prisma: the row to update or delete no longer exists (e.g. deleted by someone else)
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
    return send(res, 404, { error: { code: "NOT_FOUND", message: "Record not found" } });
  }

  console.error(err);
  send(res, 500, { error: { code: "INTERNAL", message: "Something went wrong" } });
};
