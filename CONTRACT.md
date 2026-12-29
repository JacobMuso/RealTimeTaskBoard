<!-- C. Gorski  12/28/26:  PR#6: Added Google sign-in and logout endpoints -->
<!-- C. Gorski  12/29/26:  PR#9: Set GET /boards/:id to return BoardDetail -->

# API contract

The source of truth for request/response shapes and WebSocket events is
[`packages/shared/src/index.ts`](packages/shared/src/index.ts). This file lists the endpoints.
**Any change to the contract, `prisma/schema.prisma` or this file needs approval from both of us.**

## REST endpoints

| Method | Path | Body | Returns | Minimum role | Owner |
|---|---|---|---|---|---|
| GET | `/health` | — | `{ ok: true }` | none | Jacob |
| GET | `/auth/me` | — | current user | signed in | Carolyn G |
| GET | `/auth/google` | — | redirect to Google | none | Carolyn G |
| GET | `/auth/google/callback` | — | redirect to app + sets session | none | Carolyn G |
| POST | `/auth/logout` | — | 204 | signed in | Carolyn G |
| GET | `/boards/:id` | — | `BoardDetail` | VIEWER | Carolyn G |
| POST | `/tasks` | `CreateTaskBody` | `Task` (201), added at the bottom of the column | MEMBER | Jacob |
| PATCH | `/tasks/:id` | `UpdateTaskBody` | `Task`, or 409 if the version is stale | MEMBER | Jacob |
| PATCH | `/tasks/:id/move` | `MoveTaskBody` | `Task`; 409 if the version is stale; 400 `CROSS_BOARD_MOVE` if the column is on another board | MEMBER | Jacob |
| DELETE | `/tasks/:id` | — | 204 | MEMBER | Jacob |
| POST | `/columns` | `CreateColumnBody` | `Column` (201), added at the right end of the board | MEMBER | Jacob |
| PATCH | `/columns/:id` | `UpdateColumnBody` | `Column` | MEMBER | Jacob |
| DELETE | `/columns/:id` | — | 204; also deletes the column's tasks | ADMIN (proposed) | Jacob |
| POST | `/workspaces/:id/invites` | `CreateInviteBody` | invite | ADMIN | Carolyn G |
| POST | `/workspaces` | `CreateWorkspaceBody` | `Workspace` | signed in | Carolyn G |
| PATCH | `/workspaces/:id` | `UpdateWorkspaceBody` | `Workspace` | ADMIN | Carolyn G |
| DELETE | `/workspaces/:id` | — | 204 | ADMIN | Carolyn G |
| POST | `/boards` | `CreateBoardBody` | `Board` | MEMBER | Carolyn G |
| PATCH | `/boards/:id` | `UpdateBoardBody` | `Board` | MEMBER | Carolyn G |
| DELETE | `/boards/:id` | — | 204 | ADMIN | Carolyn G |
| PATCH | `/workspaces/:id/members/:userId` | `UpdateMemberRoleBody` | `Membership` | ADMIN | Carolyn G |

## Errors

Every non-2xx response has the same body (`ApiErrorBody` in `packages/shared`):

```json
{ "error": { "code": "VERSION_CONFLICT", "message": "Task was changed by someone else", "details": {} } }
```

| Status | `code` | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Body failed its Zod schema. `details` lists `{ path, message }` for each problem. |
| 400 | `INVALID_JSON` | Body isn't valid JSON |
| 400 | other codes | A rule specific to the route, e.g. `CROSS_BOARD_MOVE` |
| 401 | `UNAUTHENTICATED` | Not signed in (Carolyn, week 2) |
| 403 | `FORBIDDEN` | Signed in but the role is too low (Carolyn, week 4) |
| 404 | `NOT_FOUND` | No such record or route |
| 409 | `VERSION_CONFLICT` | The `version` sent is stale. `details.current` is the latest copy. |
| 500 | `INTERNAL` | Bug on the server; details are logged, not sent |

## WebSocket (`/ws`)

All changes go through REST. After a change is saved, the server sends the matching event
to everyone who has joined that board.

**Client → server:** `board.join`, `board.leave`

**Server → client:** `task.created`, `task.updated`, `task.moved`, `task.deleted`, `column.created`, `column.updated`, `column.deleted`, `presence`

## Ordering and conflicts

- `position` is a float. To move a card between two others, use the midpoint of their positions.
- Every update sends the task's current `version`. If it doesn't match the database, the server returns 409.
