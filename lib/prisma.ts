import { PrismaClient } from "@prisma/client";

// Next.js dev mode hot-reloads modules, which would otherwise spawn a new
// PrismaClient (and new DB connection pool) on every file save, eventually
// exhausting Postgres connections. This singleton pattern is the standard
// fix — cache the client on the global object in development only.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
