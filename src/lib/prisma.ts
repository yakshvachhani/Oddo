// ============================================================
// Prisma Client Singleton
// Owner: Yaksh
// ============================================================
// Prevents excessive connections in Next.js dev mode
// (hot reload creates new module instances without a singleton).
// ONLY import this in server-side code (Route Handlers, Server
// Components, lib utilities). NEVER import in client components.
// ============================================================

import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
