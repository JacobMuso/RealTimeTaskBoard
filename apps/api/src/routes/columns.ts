// Owner: real-time & infra workstream (Jacob).
// Column endpoints. Columns have no version field: renaming and reordering
// columns is rare enough that last write wins is acceptable for now.
// TODO (week 4, with Carolyn): requireRole("MEMBER") on create/update, "ADMIN" on delete (proposed).
import { Router } from "express";
import { CreateColumnBody, UpdateColumnBody } from "@taskboard/shared";
import { prisma } from "../db.js";
import { toColumnDto } from "../dto.js";
import { asyncHandler, notFound, parseBody } from "../http.js";
import { broadcast } from "../ws/index.js";

export const columnsRouter = Router();

// POST /columns — add a column at the right end of a board
columnsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = parseBody(CreateColumnBody, req.body);

    const board = await prisma.board.findUnique({ where: { id: body.boardId }, select: { id: true } });
    if (!board) throw notFound("Board");

    const { _max } = await prisma.column.aggregate({
      where: { boardId: body.boardId },
      _max: { position: true },
    });

    const column = await prisma.column.create({
      data: { name: body.name, boardId: body.boardId, position: (_max.position ?? 0) + 1 },
    });

    const dto = toColumnDto(column);
    broadcast(column.boardId, { type: "column.created", column: dto });
    res.status(201).json(dto);
  }),
);

// PATCH /columns/:id — rename and/or reorder
columnsRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const body = parseBody(UpdateColumnBody, req.body);

    // update() throws Prisma error P2025 if the column doesn't exist; errorHandler turns that into a 404.
    const column = await prisma.column.update({
      where: { id: req.params.id },
      data: { name: body.name, position: body.position },
    });

    const dto = toColumnDto(column);
    broadcast(column.boardId, { type: "column.updated", column: dto });
    res.json(dto);
  }),
);

// DELETE /columns/:id — deletes the column and every task in it
columnsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const column = await prisma.column.findUnique({ where: { id: req.params.id }, select: { boardId: true } });
    if (!column) throw notFound("Column");

    // Tasks reference their column, so Postgres won't delete a column that still has tasks.
    // Delete both in one transaction: either everything goes or nothing does.
    await prisma.$transaction([
      prisma.task.deleteMany({ where: { columnId: req.params.id } }),
      prisma.column.delete({ where: { id: req.params.id } }),
    ]);

    broadcast(column.boardId, { type: "column.deleted", columnId: req.params.id });
    res.status(204).end();
  }),
);
