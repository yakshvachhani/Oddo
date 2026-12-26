// ============================================================
// Numbers for the admin overview. Counts, names and places only: no trip
// titles, notes, documents, photos or booking data is selected here, so none
// can reach the page.
// ============================================================

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { buildSeries, growthSince } from '@/lib/admin/growth'
import type { AdminOverview, GrowthMetric, GrowthRange } from '@/lib/admin/types'

// Fixed list: these names go into SQL, never anything from the request
const TABLES: Record<GrowthMetric, string> = { users: 'users', trips: 'trips', photos: 'place_photos', reviews: 'place_reviews' }
const METRICS = Object.keys(TABLES) as GrowthMetric[]

async function perDay(metric: GrowthMetric, since: Date) {
  const rows = await prisma.$queryRaw<Array<{ day: string; n: number }>>`
    SELECT to_char(created_at, 'YYYY-MM-DD') AS day, count(*)::int AS n
    FROM ${Prisma.raw(`"${TABLES[metric]}"`)}
    WHERE created_at >= ${since} GROUP BY 1`
  return new Map(rows.map((r) => [r.day, r.n]))
}

export async function getAdminOverview(days: GrowthRange): Promise<AdminOverview> {
  const now = Date.now()
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000)
  const recent = { createdAt: { gte: dayAgo } }
  const latest = { orderBy: { createdAt: 'desc' as const }, take: 8 }
  const who = { select: { fullName: true, email: true } }
  const since = growthSince(days, now)

  const [totals, last24, ai24, growth, popularCities, signups, trips, photos, reviews] = await Promise.all([
    Promise.all([prisma.user.count(), prisma.trip.count(), prisma.placePhoto.count(), prisma.placeReview.count()]),
    Promise.all([
      prisma.user.count({ where: recent }), prisma.trip.count({ where: recent }),
      prisma.placePhoto.count({ where: recent }), prisma.placeReview.count({ where: recent }),
    ]),
    // AI calls are only counted by the rate limiter, which keeps about a day of windows
    prisma.$queryRaw<Array<{ total: bigint | null }>>`
      SELECT COALESCE(SUM("count"), 0) AS total FROM rate_limits
      WHERE "key" LIKE 'ai-assistant:%' AND window_start >= ${dayAgo}`,
    Promise.all(METRICS.map((m) => perDay(m, since))),
    prisma.$queryRaw<AdminOverview['popularCities']>`
      SELECT c.id, c.name, c.country, count(DISTINCT d.trip_id)::int AS trips
      FROM itinerary_days d JOIN cities c ON c.id = d.city_id
      GROUP BY c.id ORDER BY trips DESC, c.name LIMIT 8`,
    prisma.user.findMany({ ...latest, select: { id: true, fullName: true, email: true, createdAt: true } }),
    prisma.trip.findMany({ ...latest, select: { id: true, createdAt: true, user: who } }),
    prisma.placePhoto.findMany({ ...latest, select: { id: true, createdAt: true, user: who } }),
    prisma.placeReview.findMany({ ...latest, select: { id: true, createdAt: true, placeName: true, user: who } }),
  ])

  const name = (u: { fullName: string | null; email: string }) => u.fullName || u.email
  const recentActivity: AdminOverview['recentActivity'] = [
    ...signups.map((u) => ({ id: `signup-${u.id}`, kind: 'signup' as const, who: name(u), place: null, at: u.createdAt.toISOString() })),
    ...trips.map((t) => ({ id: `trip-${t.id}`, kind: 'trip' as const, who: name(t.user), place: null, at: t.createdAt.toISOString() })),
    ...photos.map((p) => ({ id: `photo-${p.id}`, kind: 'photo' as const, who: name(p.user), place: null, at: p.createdAt.toISOString() })),
    ...reviews.map((r) => ({ id: `review-${r.id}`, kind: 'review' as const, who: name(r.user), place: r.placeName, at: r.createdAt.toISOString() })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)

  const byMetric = <T>(values: T[]) => Object.fromEntries(METRICS.map((m, i) => [m, values[i]])) as Record<GrowthMetric, T>
  return {
    totals: byMetric(totals),
    last24h: { ...byMetric(last24), aiRequests: Number(ai24[0]?.total ?? 0) },
    days,
    growth: byMetric(growth.map((counts) => buildSeries(counts, days, now))),
    popularCities,
    recentActivity,
    generatedAt: new Date(now).toISOString(),
  }
}
