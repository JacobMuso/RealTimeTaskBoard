// Owner: real-time & infra workstream.
import { Router } from "express";
import { CreateTaskBody, MoveTaskBody, UpdateTaskBody } from "@taskboard/shared";

export const tasksRouter = Router();

// POST /tasks (MEMBER)
tasksRouter.post("/", (req, res) => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error.flatten());
  // TODO: insert with Prisma, then broadcast "task.created"
  res.status(501).json({ error: "Not implemented" });
});

// PATCH /tasks/:id (MEMBER)
tasksRouter.patch("/:id", (req, res) => {
  const parsed = UpdateTaskBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error.flatten());
  // TODO: update if version matches (else 409), then broadcast "task.updated"
  res.status(501).json({ error: "Not implemented" });
});

// PATCH /tasks/:id/move (MEMBER)
tasksRouter.patch("/:id/move", (req, res) => {
  const parsed = MoveTaskBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error.flatten());
  // TODO: move if version matches (else 409), then broadcast "task.moved"
  res.status(501).json({ error: "Not implemented" });
});

// DELETE /tasks/:id (MEMBER)
tasksRouter.delete("/:id", (_req, res) => {
  // TODO: delete, then broadcast "task.deleted"
  res.status(501).json({ error: "Not implemented" });
});
