// ============================================================
// GET /api/activities — Global activity search across cities
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { activitySearchSchema } from '@/lib/validation/city.schema'
import type { Activity } from '@/types'

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAuth(request)

  const { searchParams } = new URL(request.url)
  const queryResult = activitySearchSchema.safeParse({
    q: searchParams.get('q') ?? undefined,
    cityId: searchParams.get('cityId') ?? undefined,
    category: searchParams.get('category') ?? undefined,
    limit: searchParams.get('limit') ?? undefined,
    cursor: searchParams.get('cursor') ?? undefined,
  })
  if (!queryResult.success) {
    throw new ApiError(400, queryResult.error.errors[0]?.message ?? 'Invalid query')
  }

  const { q, cityId, category, limit, cursor } = queryResult.data

  const where = {
    hiddenAt: null,
    city: { is: { hiddenAt: null } }, // a hidden city hides its activities too
    ...(q ? { OR: [
      { name: { contains: q, mode: 'insensitive' as const } },
      { description: { contains: q, mode: 'insensitive' as const } },
    ]} : {}),
    ...(cityId ? { cityId } : {}),
    ...(category ? { category } : {}),
  }

  const [activities, total] = await Promise.all([
    prisma.activity.findMany({
      where,
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: [{ rating: 'desc' }, { name: 'asc' }],
    }),
    prisma.activity.count({ where }),
  ])

  const hasMore = activities.length > limit
  const items = hasMore ? activities.slice(0, limit) : activities
  const nextCursor = hasMore ? items[items.length - 1].id : null

  const serialized: Activity[] = items.map((a) => ({
    id: a.id, cityId: a.cityId, name: a.name, description: a.description,
    category: a.category as Activity['category'],
    durationMinutes: a.durationMinutes,
    estimatedCost: a.estimatedCost?.toString() ?? null,
    currency: a.currency, imageUrl: a.imageUrl, address: a.address,
    rating: a.rating?.toString() ?? null,
  }))

  return apiSuccess({ activities: serialized, nextCursor, total })
})
