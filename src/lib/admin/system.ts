// ============================================================
// Admin "System" page. Secrets are only ever turned into yes/no here; their
// values never leave the server.
// ============================================================

import { prisma } from '@/lib/prisma'
import { ALL_RATE_LIMITS } from '@/lib/rateLimit'
import { TRIP_PHOTOS_BUCKET } from '@/lib/storage/tripPhotos'
import type { AdminSystem } from '@/lib/admin/types'

export async function getAdminSystem(): Promise<AdminSystem> {
  const started = performance.now()
  await prisma.$queryRaw`SELECT 1`
  const responseMs = Math.round(performance.now() - started)

  const [migrations, bucket, hits] = await Promise.all([
    prisma.$queryRaw<Array<{ done: number; failed: number; latest: string | null }>>`
      SELECT count(*) FILTER (WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL)::int AS done,
             count(*) FILTER (WHERE finished_at IS NULL AND rolled_back_at IS NULL)::int AS failed,
             max(migration_name) FILTER (WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL) AS latest
      FROM _prisma_migrations`.catch(() => null),
    // Throws where there is no storage schema (a plain Postgres): then the bucket isn't there
    prisma.$queryRaw<Array<{ ready: boolean }>>`
      SELECT EXISTS (SELECT 1 FROM storage.buckets WHERE id = ${TRIP_PHOTOS_BUCKET}) AS ready`.catch(() => null),
    prisma.rateLimit.findMany({
      where: {
        windowStart: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        OR: ALL_RATE_LIMITS.map((r) => ({ key: { startsWith: `${r.name}:` }, count: { gt: r.limit } })),
      },
      orderBy: { windowStart: 'desc' },
      take: 50,
    }),
  ])

  const split = (key: string) => ({ rule: key.slice(0, key.indexOf(':')), userId: key.slice(key.indexOf(':') + 1) })
  const people = await prisma.user.findMany({
    where: { id: { in: [...new Set(hits.map((h) => split(h.key).userId))] } },
    select: { id: true, email: true },
  })
  const emails = new Map(people.map((p) => [p.id, p.email]))

  return {
    database: {
      ok: true,
      responseMs,
      migrations: migrations?.[0]?.done ?? null,
      latestMigration: migrations?.[0]?.latest ?? null,
      failedMigrations: migrations?.[0]?.failed ?? null,
    },
    ai: { configured: Boolean(process.env.GEMINI_API_KEY) },
    storage: {
      bucketReady: bucket?.[0]?.ready ?? false,
      serverKeyConfigured: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    },
    rateLimitHits: hits.map((h) => {
      const { rule, userId } = split(h.key)
      const limit = ALL_RATE_LIMITS.find((r) => r.name === rule)!
      return {
        key: `${h.key}@${h.windowStart.toISOString()}`,
        limitName: limit.label,
        who: emails.get(userId) ?? 'Deleted user',
        blocked: h.count - limit.limit,
        limit: limit.limit,
        windowStart: h.windowStart.toISOString(),
      }
    }),
  }
}
