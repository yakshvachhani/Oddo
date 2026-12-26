// GET  /api/admin/activities — every activity, including hidden ones
// POST /api/admin/activities — add an activity

import { NextRequest } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAdmin, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { runAdminAction } from '@/lib/admin/actions'
import { hiddenFilter, like, pageArgs, pageOf, parseQuery } from '@/lib/admin/http'
import { assertActivityOk } from '@/lib/admin/places'
import type { AdminActivityRow } from '@/lib/admin/types'
import { parseBody } from '@/lib/validation/parseBody'
import { activityBodySchema, activityListSchema } from '@/lib/validation/admin.schema'

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAdmin(request)
  const { q, page, visibility, cityId, category, sort } = parseQuery(request, activityListSchema)
  const where: Prisma.ActivityWhereInput = {
    ...hiddenFilter(visibility),
    ...(cityId ? { cityId } : {}),
    ...(category ? { category } : {}),
    ...(q ? { OR: [{ name: like(q) }, { city: { is: { name: like(q) } } }] } : {}),
  }
  const [rows, total] = await Promise.all([
    prisma.activity.findMany({
      where,
      orderBy: [sort === 'name' ? { name: 'asc' } : { createdAt: 'desc' }, { id: 'asc' }],
      ...pageArgs(page),
      include: { city: { select: { name: true, hiddenAt: true } }, _count: { select: { itineraryItems: true } } },
    }),
    prisma.activity.count({ where }),
  ])
  return apiSuccess(pageOf<AdminActivityRow>(rows.map((a) => ({
    id: a.id,
    cityId: a.cityId,
    cityName: a.city.name,
    cityHidden: a.city.hiddenAt !== null,
    name: a.name,
    description: a.description,
    category: a.category,
    durationMinutes: a.durationMinutes,
    estimatedCost: a.estimatedCost?.toString() ?? null,
    currency: a.currency,
    imageUrl: a.imageUrl,
    address: a.address,
    rating: a.rating?.toString() ?? null,
    hiddenAt: a.hiddenAt?.toISOString() ?? null,
    usedCount: a._count.itineraryItems,
  })), total, page))
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAdmin(request)
  const data = await parseBody(request, activityBodySchema)
  return apiSuccess(await runAdminAction(userId, async (tx) => {
    const city = await assertActivityOk(tx, data)
    const activity = await tx.activity.create({ data, select: { id: true } })
    return {
      result: activity,
      audit: { action: 'ACTIVITY_ADDED', targetType: 'ACTIVITY', targetId: activity.id, targetLabel: `${data.name} (${city.name})` },
    }
  }), 201)
})
