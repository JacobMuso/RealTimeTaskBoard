# API contract

The source of truth for request/response shapes and WebSocket events is
[`packages/shared/src/index.ts`](packages/shared/src/index.ts). This file lists the endpoints.
**Any change to the contract, `prisma/schema.prisma` or this file needs approval from both of us.**

## REST endpoints

| Method | Path | Body | Returns | Minimum role | Owner |
|---|---|---|---|---|---|
| GET | `/health` | — | `{ ok: true }` | none | Jacob |
| GET | `/auth/me` | — | current user | signed in | Carolyn G |
| GET | `/boards/:id` | — | board + columns + tasks | VIEWER | Carolyn G |
| POST | `/tasks` | `CreateTaskBody` | `Task` | MEMBER | Jacob |
| PATCH | `/tasks/:id` | `UpdateTaskBody` | `Task`, or 409 if the version is stale | MEMBER | Jacob |
| PATCH | `/tasks/:id/move` | `MoveTaskBody` | `Task`, or 409 if the version is stale | MEMBER | Jacob |
| DELETE | `/tasks/:id` | — | 204 | MEMBER | Jacob |
| POST | `/workspaces/:id/invites` | `CreateInviteBody` | invite | ADMIN | Carolyn G |
| POST | `/workspaces` | `CreateWorkspaceBody` | `Workspace` | signed in | Carolyn G |
| PATCH | `/workspaces/:id` | `UpdateWorkspaceBody` | `Workspace` | ADMIN | Carolyn G |
| DELETE | `/workspaces/:id` | — | 204 | ADMIN | Carolyn G |
| POST | `/workspaces/:id/boards` | `CreateBoardBody` | `Board` | MEMBER | Carolyn G |
| PATCH | `/boards/:id` | `UpdateBoardBody` | `Board` | MEMBER | Carolyn G |
| DELETE | `/boards/:id` | — | 204 | ADMIN | Carolyn G |
| PATCH | `/workspaces/:id/members/:userId` | `UpdateMemberRoleBody` | `Membership` | ADMIN | Carolyn G |

## WebSocket (`/ws`)

All changes go through REST. After a change is saved, the server sends the matching event
to everyone who has joined that board.

**Client → server:** `board.join`, `board.leave`

**Server → client:** `task.created`, `task.updated`, `task.moved`, `task.deleted`, `presence`

## Ordering and conflicts

- `position` is a float. To move a card between two others, use the midpoint of their positions.
- Every update sends the task's current `version`. If it doesn't match the database, the server returns 409.
