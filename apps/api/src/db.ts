// One shared Prisma client for the whole API process.
// Each PrismaClient opens its own pool of database connections, so creating one
// per request would quickly exhaust Postgres. Import `prisma` from here instead.
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
