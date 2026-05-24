import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var _prisma: PrismaClient | undefined;
}

function createPrismaClient() {
  return new PrismaClient();
}

// In production, always use a singleton. In dev, store on globalThis so
// hot-reloads reuse the same connection pool — but only after running
// `prisma generate` to ensure the client schema matches the database schema.
export const prisma: PrismaClient =
  process.env.NODE_ENV === "production"
    ? createPrismaClient()
    : (globalThis._prisma ??= createPrismaClient());
