// Converts database rows into the shapes the API contract promises.
// Database rows can have extra fields (like updatedAt) that clients shouldn't
// depend on, so responses always go through these functions.
import type { Column as ColumnRow, Task as TaskRow } from "@prisma/client";
import type { Column, Task } from "@taskboard/shared";

export function toTaskDto(task: TaskRow): Task {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    columnId: task.columnId,
    position: task.position,
    version: task.version,
  };
}

export function toColumnDto(column: ColumnRow): Column {
  return {
    id: column.id,
    name: column.name,
    position: column.position,
    boardId: column.boardId,
  };
}
