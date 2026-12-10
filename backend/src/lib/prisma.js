import { PrismaClient } from '@prisma/client'

// Reuse a single PrismaClient instance across the app (and across
// nodemon hot-reloads in dev) instead of creating a new pool per request.
const globalForPrisma = globalThis

export const prisma =
  globalForPrisma.__prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__prisma = prisma
}
