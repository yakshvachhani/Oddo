// GET  /api/admin/cities — every city, including hidden ones, with usage counts
//      ?view=options     — just id and name of all of them, for menus
// POST /api/admin/cities — add a city

import { NextRequest } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAdmin, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { runAdminAction } from '@/lib/admin/actions'
import { hiddenFilter, like, pageArgs, pageOf, parseQuery } from '@/lib/admin/http'
import { assertCityUnique } from '@/lib/admin/places'
import type { AdminCityRow } from '@/lib/admin/types'
import { parseBody } from '@/lib/validation/parseBody'
import { cityBodySchema, cityListSchema } from '@/lib/validation/admin.schema'

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAdmin(request)
  if (new URL(request.url).searchParams.get('view') === 'options') {
    return apiSuccess(await prisma.city.findMany({
      orderBy: [{ name: 'asc' }, { country: 'asc' }], select: { id: true, name: true, country: true },
    }))
  }

  const { q, page, visibility, sort } = parseQuery(request, cityListSchema)
  const where: Prisma.CityWhereInput = {
    ...hiddenFilter(visibility),
    ...(q ? { OR: [{ name: like(q) }, { country: like(q) }] } : {}),
  }
  const [rows, total] = await Promise.all([
    prisma.city.findMany({
      where,
      orderBy: [sort === 'name' ? { name: 'asc' } : { createdAt: 'desc' }, { id: 'asc' }],
      ...pageArgs(page),
      include: { _count: { select: { activities: true, savedDestinations: true } } },
    }),
    prisma.city.count({ where }),
  ])
  // Trips, not days: a week in Tokyo is one trip
  const used = await prisma.itineraryDay.groupBy({ by: ['cityId', 'tripId'], where: { cityId: { in: rows.map((c) => c.id) } } })
  const trips = new Map<string, number>()
  for (const { cityId } of used) if (cityId) trips.set(cityId, (trips.get(cityId) ?? 0) + 1)

  return apiSuccess(pageOf<AdminCityRow>(rows.map((c) => ({
    id: c.id,
    name: c.name,
    country: c.country,
    countryCode: c.countryCode,
    description: c.description,
    imageUrl: c.imageUrl,
    latitude: c.latitude?.toString() ?? null,
    longitude: c.longitude?.toString() ?? null,
    timezone: c.timezone,
    hiddenAt: c.hiddenAt?.toISOString() ?? null,
    activityCount: c._count.activities,
    savedCount: c._count.savedDestinations,
    tripCount: trips.get(c.id) ?? 0,
  })), total, page))
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAdmin(request)
  const data = await parseBody(request, cityBodySchema)
  return apiSuccess(await runAdminAction(userId, async (tx) => {
    await assertCityUnique(tx, data)
    const city = await tx.city.create({ data, select: { id: true } })
    return {
      result: city,
      audit: { action: 'CITY_ADDED', targetType: 'CITY', targetId: city.id, targetLabel: `${data.name}, ${data.country}` },
    }
  }), 201)
})
