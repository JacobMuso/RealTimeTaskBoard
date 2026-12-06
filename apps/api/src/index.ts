import express from "express";
import { createServer } from "node:http";
import { authMiddleware } from "./middleware/auth.js";
import { authRouter } from "./routes/auth.js";
import { boardsRouter } from "./routes/boards.js";
import { tasksRouter } from "./routes/tasks.js";
import { attachWebSocketServer } from "./ws/index.js";

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/auth", authRouter);
app.use(authMiddleware);
app.use("/boards", boardsRouter);
app.use("/tasks", tasksRouter);

const server = createServer(app);
attachWebSocketServer(server);

const port = Number(process.env.PORT ?? 4000);
server.listen(port, () => console.log(`API listening on :${port}`));
