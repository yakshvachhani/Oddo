// ============================================================
// Read-only numbers for the admin dashboard.
// Counts and recent signups only: no trip content, notes, documents, photos
// or booking data is selected here, so none can reach the page.
// ============================================================

import { prisma } from '@/lib/prisma'

export interface AdminStats {
  totals: { users: number; trips: number; photoUploads: number }
  last24h: { signups: number; trips: number; photoUploads: number; aiRequests: number }
  recentSignups: Array<{ id: string; email: string; fullName: string | null; createdAt: string }>
  generatedAt: string
  notes: string[]
}

export async function getAdminStats(): Promise<AdminStats> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)

  const [users, trips, photos, signups24, trips24, photos24, ai24, recent] = await Promise.all([
    prisma.user.count(),
    prisma.trip.count(),
    prisma.placePhoto.count(),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.trip.count({ where: { createdAt: { gte: since } } }),
    prisma.placePhoto.count({ where: { createdAt: { gte: since } } }),
    // AI calls are only counted by the rate limiter, which keeps about a day of windows
    prisma.$queryRaw<Array<{ total: bigint | null }>>`
      SELECT COALESCE(SUM("count"), 0) AS total FROM rate_limits
      WHERE "key" LIKE 'ai-assistant:%' AND window_start >= ${since}`,
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { id: true, email: true, fullName: true, createdAt: true },
    }),
  ])

  return {
    totals: { users, trips, photoUploads: photos },
    last24h: { signups: signups24, trips: trips24, photoUploads: photos24, aiRequests: Number(ai24[0]?.total ?? 0) },
    recentSignups: recent.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() })),
    generatedAt: new Date().toISOString(),
    notes: [
      'AI requests are counted from the rate limiter and only cover the last 24 hours.',
      'Photo uploads count photos that still exist (deleted photos are not counted).',
    ],
  }
}
