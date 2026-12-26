// ============================================================
// GET /api/cities    — Search and list cities
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { citySearchSchema } from '@/lib/validation/city.schema'
import type { City } from '@/types'

function serializeCity(city: {
  id: string; name: string; country: string; countryCode: string
  description: string | null; imageUrl: string | null
  latitude: object | null; longitude: object | null; timezone: string | null
}): City {
  return {
    id: city.id, name: city.name, country: city.country,
    countryCode: city.countryCode, description: city.description,
    imageUrl: city.imageUrl,
    latitude: city.latitude?.toString() ?? null,
    longitude: city.longitude?.toString() ?? null,
    timezone: city.timezone,
  }
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAuth(request)

  const { searchParams } = new URL(request.url)
  const queryResult = citySearchSchema.safeParse({
    q: searchParams.get('q') ?? undefined,
    country: searchParams.get('country') ?? undefined,
    limit: searchParams.get('limit') ?? undefined,
    cursor: searchParams.get('cursor') ?? undefined,
  })
  if (!queryResult.success) {
    throw new ApiError(400, queryResult.error.errors[0]?.message ?? 'Invalid query')
  }

  const { q, country, limit, cursor } = queryResult.data

  const where = {
    hiddenAt: null,
    ...(q ? { OR: [
      { name: { contains: q, mode: 'insensitive' as const } },
      { country: { contains: q, mode: 'insensitive' as const } },
    ]} : {}),
    ...(country ? { countryCode: country } : {}),
  }

  const [cities, total] = await Promise.all([
    prisma.city.findMany({
      where,
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { name: 'asc' },
    }),
    prisma.city.count({ where }),
  ])

  const hasMore = cities.length > limit
  const items = hasMore ? cities.slice(0, limit) : cities
  const nextCursor = hasMore ? items[items.length - 1].id : null

  return apiSuccess({ cities: items.map(serializeCity), nextCursor, total })
})
