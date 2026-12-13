// Owner: real-time & infra workstream (Jacob).
// Task endpoints. Every change is saved first, then broadcast over the
// WebSocket to everyone viewing the task's board.
// TODO (week 4, with Carolyn): requireRole("MEMBER") on every route here.
import type { Prisma } from "@prisma/client";
import { Router } from "express";
import { CreateTaskBody, MoveTaskBody, UpdateTaskBody } from "@taskboard/shared";
import { prisma } from "../db.js";
import { toTaskDto } from "../dto.js";
import { asyncHandler, HttpError, notFound, parseBody } from "../http.js";
import { broadcast } from "../ws/index.js";

export const tasksRouter = Router();

/** Finds which board a column is on (needed to know who to broadcast to). 404 if it doesn't exist. */
async function boardIdForColumn(columnId: string): Promise<string> {
  const column = await prisma.column.findUnique({ where: { id: columnId }, select: { boardId: true } });
  if (!column) throw notFound("Column");
  return column.boardId;
}

/** Position for a new task: one past the current last task in the column. */
async function nextPosition(columnId: string): Promise<number> {
  const { _max } = await prisma.task.aggregate({ where: { columnId }, _max: { position: true } });
  return (_max.position ?? 0) + 1;
}

/**
 * Optimistic concurrency control. Applies `changes` only if the task's version in
 * the database still equals `expectedVersion`, and bumps the version in the same
 * statement, so two people editing at once can't silently overwrite each other.
 * - No row matched and the task exists  -> someone else changed it first: 409
 * - No row matched and the task is gone -> 404
 */
async function updateWithVersion(
  id: string,
  expectedVersion: number,
  changes: Prisma.TaskUncheckedUpdateManyInput,
) {
  const { count } = await prisma.task.updateMany({
    where: { id, version: expectedVersion },
    data: { ...changes, version: { increment: 1 } },
  });

  if (count === 0) {
    const current = await prisma.task.findUnique({ where: { id } });
    if (!current) throw notFound("Task");
    throw new HttpError(409, "VERSION_CONFLICT", "Task was changed by someone else", {
      current: toTaskDto(current),
    });
  }

  return prisma.task.findUniqueOrThrow({ where: { id } });
}

// POST /tasks — create a task at the bottom of a column
tasksRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = parseBody(CreateTaskBody, req.body);
    const boardId = await boardIdForColumn(body.columnId);

    const task = await prisma.task.create({
      data: {
        title: body.title,
        description: body.description,
        columnId: body.columnId,
        position: await nextPosition(body.columnId),
      },
    });

    const dto = toTaskDto(task);
    broadcast(boardId, { type: "task.created", task: dto });
    res.status(201).json(dto);
  }),
);

// PATCH /tasks/:id — edit title and/or description
tasksRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const { version, ...changes } = parseBody(UpdateTaskBody, req.body);
    const task = await updateWithVersion(req.params.id, version, changes);

    const dto = toTaskDto(task);
    broadcast(await boardIdForColumn(task.columnId), { type: "task.updated", task: dto });
    res.json(dto);
  }),
);

// PATCH /tasks/:id/move — move to another column and/or position on the same board
tasksRouter.patch(
  "/:id/move",
  asyncHandler(async (req, res) => {
    const body = parseBody(MoveTaskBody, req.body);

    const existing = await prisma.task.findUnique({
      where: { id: req.params.id },
      select: { column: { select: { boardId: true } } },
    });
    if (!existing) throw notFound("Task");

    const boardId = await boardIdForColumn(body.columnId);
    if (boardId !== existing.column.boardId) {
      throw new HttpError(400, "CROSS_BOARD_MOVE", "A task can only move between columns on the same board");
    }

    const task = await updateWithVersion(req.params.id, body.version, {
      columnId: body.columnId,
      position: body.position,
    });

    const dto = toTaskDto(task);
    broadcast(boardId, { type: "task.moved", task: dto });
    res.json(dto);
  }),
);

// DELETE /tasks/:id
tasksRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      select: { column: { select: { boardId: true } } },
    });
    if (!task) throw notFound("Task");

    await prisma.task.delete({ where: { id: req.params.id } });

    broadcast(task.column.boardId, { type: "task.deleted", taskId: req.params.id });
    res.status(204).end();
  }),
);
