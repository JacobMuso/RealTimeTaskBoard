// Seeds a fake user, workspace and board so the UI can be built before real auth exists.
// Fixed IDs make the seed safe to run repeatedly and let the API's stand-in user
// (apps/api/src/middleware/auth.ts) match a real row in the database.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const DEV_USER_ID = "00000000-0000-4000-8000-000000000001";
const WORKSPACE_ID = "00000000-0000-4000-8000-000000000101";
const BOARD_ID = "00000000-0000-4000-8000-000000000201";
const COLUMN_IDS = [
  "00000000-0000-4000-8000-000000000301",
  "00000000-0000-4000-8000-000000000302",
  "00000000-0000-4000-8000-000000000303",
];
const TASK_ID = "00000000-0000-4000-8000-000000000401";

async function main() {
  await prisma.user.upsert({
    where: { id: DEV_USER_ID },
    update: {},
    create: { id: DEV_USER_ID, email: "dev@taskboard.local", name: "Dev User" },
  });

  await prisma.workspace.upsert({
    where: { id: WORKSPACE_ID },
    update: {},
    create: { id: WORKSPACE_ID, name: "Demo Workspace" },
  });

  await prisma.membership.upsert({
    where: { userId_workspaceId: { userId: DEV_USER_ID, workspaceId: WORKSPACE_ID } },
    update: {},
    create: { userId: DEV_USER_ID, workspaceId: WORKSPACE_ID, role: "ADMIN" },
  });

  await prisma.board.upsert({
    where: { id: BOARD_ID },
    update: {},
    create: { id: BOARD_ID, name: "Demo Board", workspaceId: WORKSPACE_ID },
  });

  const columnNames = ["To do", "In progress", "Done"];
  for (const [i, id] of COLUMN_IDS.entries()) {
    await prisma.column.upsert({
      where: { id },
      update: {},
      create: { id, name: columnNames[i], position: i + 1, boardId: BOARD_ID },
    });
  }

  await prisma.task.upsert({
    where: { id: TASK_ID },
    update: {},
    create: { id: TASK_ID, title: "Sample task", position: 1, columnId: COLUMN_IDS[0] },
  });

  console.log(`Seeded dev user ${DEV_USER_ID}, workspace ${WORKSPACE_ID}, board ${BOARD_ID}`);
}

main().finally(() => prisma.$disconnect());
