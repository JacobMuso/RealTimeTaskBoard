// C. Gorski  12/31/26:  PR#13: Added cookie parsing
// Builds the Express app and HTTP server without starting it, so tests can
// start their own copy on a random port. index.ts starts the real one.
import cookieParser from "cookie-parser";
import express from "express";
import { createServer } from "node:http";
import { errorHandler, notFoundHandler } from "./http.js";
import { authMiddleware } from "./middleware/auth.js";
import { authRouter } from "./routes/auth.js";
import { boardsRouter } from "./routes/boards.js";
import { columnsRouter } from "./routes/columns.js";
import { tasksRouter } from "./routes/tasks.js";
import { attachWebSocketServer } from "./ws/index.js";

export function createAppServer() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser(process.env.SESSION_SECRET));

  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.use("/auth", authRouter);
  app.use(authMiddleware);
  app.use("/boards", boardsRouter);
  app.use("/columns", columnsRouter);
  app.use("/tasks", tasksRouter);

  // These two must come after every route.
  app.use(notFoundHandler);
  app.use(errorHandler);

  const server = createServer(app);
  attachWebSocketServer(server);
  return server;
}
