// Owner: auth & roles workstream (workspaces, boards, invites).
// C. Gorski  12/29/26:  PR#8: Added GET /boards/:id handler
import { Router } from "express";
import { prisma } from "../db.js";
import { toColumnDto, toTaskDto } from "../dto.js";
import { asyncHandler, notFound } from "../http.js";

export const boardsRouter = Router();

// GET /boards/:id — board + columns + tasks
boardsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const board = await prisma.board.findUnique({
      where: { id: req.params.id },
      include: {
        columns: {
          orderBy: { position: "asc" },
          include: { tasks: { orderBy: { position: "asc" } } },
        },
      },
    });
    if (!board) throw notFound("Board");

    res.json({
      id: board.id,
      name: board.name,
      workspaceId: board.workspaceId,
      columns: board.columns.map((column) => ({
        ...toColumnDto(column),
        tasks: column.tasks.map(toTaskDto),
      })),
    });
  }),
);