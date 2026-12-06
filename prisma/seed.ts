// Seeds a fake user, workspace and board so the UI can be built before real auth exists.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "dev@taskboard.local" },
    update: {},
    create: { email: "dev@taskboard.local", name: "Dev User" },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: "Demo Workspace",
      memberships: { create: { userId: user.id, role: "ADMIN" } },
      boards: {
        create: {
          name: "Demo Board",
          columns: {
            create: [
              { name: "To do", position: 1, tasks: { create: [{ title: "Sample task", position: 1 }] } },
              { name: "In progress", position: 2 },
              { name: "Done", position: 3 },
            ],
          },
        },
      },
    },
  });

  console.log(`Seeded user ${user.id} and workspace ${workspace.id}`);
}

main().finally(() => prisma.$disconnect());
