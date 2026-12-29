// The API contract. Both apps import from here.
// Changes to this file need approval from both developers.
// C. Gorski  12/22/26:  PR#3: Added workspace and board schemas
// C. Gorski  12/28/26:  PR#7: Added BoardDetail and ColumnWithTasks schemas
import { z } from "zod";

export const Role = z.enum(["ADMIN", "MEMBER", "VIEWER"]);
export type Role = z.infer<typeof Role>;

export const Task = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().nullable(),
  columnId: z.string().uuid(),
  position: z.number(),
  version: z.number().int(),
});
export type Task = z.infer<typeof Task>;

export const Column = z.object({
  id: z.string().uuid(),
  name: z.string(),
  position: z.number(),
  boardId: z.string().uuid(),
});
export type Column = z.infer<typeof Column>;

export const Board = z.object({
  id: z.string().uuid(),
  name: z.string(),
  workspaceId: z.string().uuid(),
});
export type Board = z.infer<typeof Board>;

export const ColumnWithTasks = Column.extend({
  tasks: z.array(Task),
});
export type ColumnWithTasks = z.infer<typeof ColumnWithTasks>;

// TODO: may switch to flat lists (columns + tasks) if live updates are easier that way. Decide with Jacob.

export const BoardDetail = Board.extend({
  columns: z.array(ColumnWithTasks),
});
export type BoardDetail = z.infer<typeof BoardDetail>;

// ---- Request bodies ----
export const CreateTaskBody = Task.pick({ title: true, description: true, columnId: true });
export type CreateTaskBody = z.infer<typeof CreateTaskBody>;

export const UpdateTaskBody = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().nullable().optional(),
  version: z.number().int(),
});
export type UpdateTaskBody = z.infer<typeof UpdateTaskBody>;

export const MoveTaskBody = z.object({
  columnId: z.string().uuid(),
  position: z.number(),
  version: z.number().int(),
});
export type MoveTaskBody = z.infer<typeof MoveTaskBody>;

export const CreateColumnBody = z.object({
  boardId: z.string().uuid(),
  name: z.string().min(1).max(100),
});
export type CreateColumnBody = z.infer<typeof CreateColumnBody>;

// Rename and/or reorder a column. At least one field is required.
export const UpdateColumnBody = z
  .object({
    name: z.string().min(1).max(100).optional(),
    position: z.number().optional(),
  })
  .refine((body) => body.name !== undefined || body.position !== undefined, {
    message: "Provide name, position or both",
  });
export type UpdateColumnBody = z.infer<typeof UpdateColumnBody>;

export const CreateInviteBody = z.object({
  email: z.string().email(),
  role: Role,
});
export type CreateInviteBody = z.infer<typeof CreateInviteBody>;

export const CreateWorkspaceBody = z.object({
  name: z.string().trim().min(1).max(100),
});
export type CreateWorkspaceBody = z.infer<typeof CreateWorkspaceBody>;

export const UpdateWorkspaceBody = z.object({
  name: z.string().trim().min(1).max(100),
});
export type UpdateWorkspaceBody = z.infer<typeof UpdateWorkspaceBody>;

export const CreateBoardBody = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
});
export type CreateBoardBody = z.infer<typeof CreateBoardBody>;

export const UpdateBoardBody = z.object({
  name: z.string().trim().min(1).max(100),
});
export type UpdateBoardBody = z.infer<typeof UpdateBoardBody>;

export const UpdateMemberRoleBody = z.object({
  role: Role,
});
export type UpdateMemberRoleBody = z.infer<typeof UpdateMemberRoleBody>;

// ---- Errors ----
// Every non-2xx response from the API has this shape.
export const ApiErrorBody = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBody>;

// ---- WebSocket events ----
export const ClientEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("board.join"), boardId: z.string().uuid() }),
  z.object({ type: z.literal("board.leave"), boardId: z.string().uuid() }),
]);
export type ClientEvent = z.infer<typeof ClientEvent>;

export const ServerEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("task.created"), task: Task }),
  z.object({ type: z.literal("task.updated"), task: Task }),
  z.object({ type: z.literal("task.moved"), task: Task }),
  z.object({ type: z.literal("task.deleted"), taskId: z.string().uuid() }),
  z.object({ type: z.literal("column.created"), column: Column }),
  z.object({ type: z.literal("column.updated"), column: Column }),
  // Deleting a column also deletes its tasks; clients drop them without separate task.deleted events.
  z.object({ type: z.literal("column.deleted"), columnId: z.string().uuid() }),
  z.object({ type: z.literal("presence"), userIds: z.array(z.string().uuid()) }),
]);
export type ServerEvent = z.infer<typeof ServerEvent>;
