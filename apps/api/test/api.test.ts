// C. Gorski  1/1/27:  PR#14: Tests now sign in before sending requests
// Integration tests for the task and column APIs.
// They start the real app on a random port and talk to a real Postgres, so the
// database must be running and migrated (locally: npm run db:up && npm run db:migrate).
// Each run creates its own workspace, boards and columns and deletes them afterwards.
//
// Run with: npm test
import "../src/env.js"; // loads DATABASE_URL from the repo-root .env when running locally
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { after, before, describe, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import WebSocket from "ws";
import type { ServerEvent } from "@taskboard/shared";
import { createAppServer } from "../src/app.js";
import { prisma } from "../src/db.js";

// CI has no .env, so fall back to a test-only secret. Must be set before the app is created.
process.env.SESSION_SECRET ||= "test-secret";

const server = createAppServer();
let base = "";
let userId = "";
let cookie = ""; // sent with every request, so the tests count as signed in

/** Builds the same signed session cookie that the server sets on sign-in. */
function signSession(id: string) {
  const stamp = createHmac("sha256", process.env.SESSION_SECRET!).update(id).digest("base64").replace(/=+$/, "");
  return `session=${encodeURIComponent(`s:${id}.${stamp}`)}`;
}

const ids = { workspace: "", board: "", otherBoard: "", todo: "", done: "", elsewhere: "" };

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;

  const user = await prisma.user.create({
    data: { email: `api-test-${randomUUID()}@taskboard.local`, name: "API test user" },
  });
  userId = user.id;
  cookie = signSession(user.id);

  const workspace = await prisma.workspace.create({
    data: {
      name: "API test workspace",
      boards: {
        create: [
          { name: "Test board", columns: { create: [{ name: "To do", position: 1 }, { name: "Done", position: 2 }] } },
          { name: "Other board", columns: { create: [{ name: "Elsewhere", position: 1 }] } },
        ],
      },
    },
    include: { boards: { include: { columns: true } } },
  });

  const board = workspace.boards.find((b) => b.name === "Test board")!;
  const otherBoard = workspace.boards.find((b) => b.name === "Other board")!;
  ids.workspace = workspace.id;
  ids.board = board.id;
  ids.otherBoard = otherBoard.id;
  ids.todo = board.columns.find((c) => c.name === "To do")!.id;
  ids.done = board.columns.find((c) => c.name === "Done")!.id;
  ids.elsewhere = otherBoard.columns[0].id;
});

after(async () => {
  // Delete children before parents, because of the foreign keys.
  const inWorkspace = { board: { workspaceId: ids.workspace } };
  await prisma.task.deleteMany({ where: { column: inWorkspace } });
  await prisma.column.deleteMany({ where: inWorkspace });
  await prisma.board.deleteMany({ where: { workspaceId: ids.workspace } });
  await prisma.workspace.delete({ where: { id: ids.workspace } });
  await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

/** Sends a JSON request and returns the status and parsed body. */
async function api(method: string, path: string, body?: unknown): Promise<{ status: number; body: any }> {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

/** Opens a WebSocket, joins a board and records every event it receives. */
async function watchBoard(boardId: string) {
  const socket = new WebSocket(`${base.replace("http", "ws")}/ws`);
  const events: ServerEvent[] = [];
  socket.on("message", (data) => events.push(JSON.parse(data.toString())));
  await new Promise((resolve, reject) => {
    socket.once("open", resolve);
    socket.once("error", reject);
  });
  socket.send(JSON.stringify({ type: "board.join", boardId }));
  await sleep(100); // give the server a moment to process the join
  return {
    types: async () => {
      await sleep(100); // let in-flight events arrive
      return events.map((e) => e.type);
    },
    close: () => socket.close(),
  };
}

const newTask = (title: string, columnId = ids.todo) => api("POST", "/tasks", { title, description: null, columnId });

describe("tasks", () => {
  test("rejects an invalid body with every problem listed", async () => {
    const res = await api("POST", "/tasks", { description: null });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "VALIDATION_FAILED");
    const paths = res.body.error.details.map((d: any) => d.path);
    assert.ok(paths.includes("title"));
    assert.ok(paths.includes("columnId"));
  });

  test("returns 404 for a column that doesn't exist", async () => {
    const res = await newTask("Lost", "00000000-0000-4000-8000-00000000dead");
    assert.equal(res.status, 404);
  });

  test("creates tasks at the bottom of the column and broadcasts them", async () => {
    const watcher = await watchBoard(ids.board);
    const first = await newTask("First");
    const second = await newTask("Second");

    assert.equal(first.status, 201);
    assert.equal(first.body.version, 1);
    assert.ok(second.body.position > first.body.position);
    assert.equal(first.body.updatedAt, undefined, "responses only contain contract fields");
    assert.deepEqual(await watcher.types(), ["task.created", "task.created"]);
    watcher.close();
  });

  test("an edit bumps the version, and a stale version gets 409 with the current task", async () => {
    const { body: task } = await newTask("Draft");

    const edited = await api("PATCH", `/tasks/${task.id}`, { title: "Final", version: 1 });
    assert.equal(edited.status, 200);
    assert.equal(edited.body.title, "Final");
    assert.equal(edited.body.version, 2);

    const stale = await api("PATCH", `/tasks/${task.id}`, { title: "Overwrite?", version: 1 });
    assert.equal(stale.status, 409);
    assert.equal(stale.body.error.code, "VERSION_CONFLICT");
    assert.equal(stale.body.error.details.current.title, "Final");
    assert.equal(stale.body.error.details.current.version, 2);
  });

  test("two simultaneous edits with the same version: exactly one wins", async () => {
    const { body: task } = await newTask("Contested");

    const results = await Promise.all([
      api("PATCH", `/tasks/${task.id}`, { title: "Alice", version: 1 }),
      api("PATCH", `/tasks/${task.id}`, { title: "Bob", version: 1 }),
    ]);

    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    const saved = await prisma.task.findUniqueOrThrow({ where: { id: task.id } });
    assert.equal(saved.version, 2);
  });

  test("moves within a board, but not to another board", async () => {
    const watcher = await watchBoard(ids.board);
    const { body: task } = await newTask("Movable");

    const moved = await api("PATCH", `/tasks/${task.id}/move`, { columnId: ids.done, position: 0.5, version: 1 });
    assert.equal(moved.status, 200);
    assert.equal(moved.body.columnId, ids.done);
    assert.equal(moved.body.position, 0.5);
    assert.equal(moved.body.version, 2);

    const crossBoard = await api("PATCH", `/tasks/${task.id}/move`, { columnId: ids.elsewhere, position: 1, version: 2 });
    assert.equal(crossBoard.status, 400);
    assert.equal(crossBoard.body.error.code, "CROSS_BOARD_MOVE");

    assert.deepEqual(await watcher.types(), ["task.created", "task.moved"]);
    watcher.close();
  });

  test("deletes a task; later requests for it get 404", async () => {
    const { body: task } = await newTask("Temporary");

    assert.equal((await api("DELETE", `/tasks/${task.id}`)).status, 204);
    assert.equal((await api("DELETE", `/tasks/${task.id}`)).status, 404);
    assert.equal((await api("PATCH", `/tasks/${task.id}`, { title: "x", version: 1 })).status, 404);
  });
});

describe("columns", () => {
  test("creates a column at the right end, renames it, and deletes it with its tasks", async () => {
    const watcher = await watchBoard(ids.board);

    const created = await api("POST", "/columns", { boardId: ids.board, name: "Review" });
    assert.equal(created.status, 201);
    assert.equal(created.body.position, 3);

    const renamed = await api("PATCH", `/columns/${created.body.id}`, { name: "QA" });
    assert.equal(renamed.status, 200);
    assert.equal(renamed.body.name, "QA");

    await newTask("Inside QA", created.body.id);
    assert.equal((await api("DELETE", `/columns/${created.body.id}`)).status, 204);
    assert.equal(await prisma.task.count({ where: { columnId: created.body.id } }), 0);

    assert.deepEqual(await watcher.types(), ["column.created", "column.updated", "task.created", "column.deleted"]);
    watcher.close();
  });

  test("requires a name or a position when updating", async () => {
    const res = await api("PATCH", `/columns/${ids.todo}`, {});
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "VALIDATION_FAILED");
  });

  test("returns 404 when renaming a column that doesn't exist", async () => {
    const res = await api("PATCH", "/columns/00000000-0000-4000-8000-00000000dead", { name: "Ghost" });
    assert.equal(res.status, 404);
  });
});