// Owner: auth & roles workstream (workspaces, boards, invites).
import { Router } from "express";

export const boardsRouter = Router();

// TODO: GET /boards/:id — board + columns + tasks (VIEWER)
boardsRouter.get("/:id", (_req, res) => res.status(501).json({ error: "Not implemented" }));
