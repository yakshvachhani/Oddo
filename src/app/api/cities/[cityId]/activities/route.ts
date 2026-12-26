// ============================================================
// GET /api/cities/[cityId]/activities — Activities for a city
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { activitySearchSchema } from '@/lib/validation/city.schema'
import type { Activity } from '@/types'

function serializeActivity(a: {
  id: string; cityId: string; name: string; description: string | null
  category: string; durationMinutes: number | null; estimatedCost: object | null
  currency: string; imageUrl: string | null; address: string | null; rating: object | null
}): Activity {
  return {
    id: a.id, cityId: a.cityId, name: a.name, description: a.description,
    category: a.category as Activity['category'],
    durationMinutes: a.durationMinutes,
    estimatedCost: a.estimatedCost?.toString() ?? null,
    currency: a.currency, imageUrl: a.imageUrl, address: a.address,
    rating: a.rating?.toString() ?? null,
  }
}

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { cityId: string } }) => {
    await requireAuth(request)

    const city = await prisma.city.findFirst({
      where: { id: params.cityId, hiddenAt: null },
      select: { id: true },
    })
    if (!city) throw new ApiError(404, 'City not found.')

    const { searchParams } = new URL(request.url)
    const queryResult = activitySearchSchema.safeParse({
      q: searchParams.get('q') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      cursor: searchParams.get('cursor') ?? undefined,
    })
    if (!queryResult.success) {
      throw new ApiError(400, queryResult.error.errors[0]?.message ?? 'Invalid query')
    }

    const { q, category, limit, cursor } = queryResult.data

    const where = {
      hiddenAt: null,
      cityId: params.cityId,
      ...(q ? { OR: [
        { name: { contains: q, mode: 'insensitive' as const } },
        { description: { contains: q, mode: 'insensitive' as const } },
      ]} : {}),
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

    return apiSuccess({ activities: items.map(serializeActivity), nextCursor, total })
  }
)
