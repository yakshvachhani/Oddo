// GET /api/admin/trips — title, owner, dates, status and member count ONLY.
// The select below is the privacy boundary: never add notes, documents,
// bookings, expenses, journals, budgets or itinerary data to it.

import { NextRequest } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAdmin, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { like, pageArgs, pageOf, parseQuery } from '@/lib/admin/http'
import type { AdminTripRow } from '@/lib/admin/types'
import { tripListSchema } from '@/lib/validation/admin.schema'

const SORTS: Record<string, Prisma.TripOrderByWithRelationInput> = {
  newest: { createdAt: 'desc' },
  start: { startDate: 'desc' },
  title: { title: 'asc' },
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAdmin(request)
  const { q, page, status, sort } = parseQuery(request, tripListSchema)
  const where: Prisma.TripWhereInput = {
    ...(status === 'all' ? {} : { status }),
    ...(q ? { OR: [{ title: like(q) }, { user: { is: { email: like(q) } } }, { user: { is: { fullName: like(q) } } }] } : {}),
  }
  const [rows, total] = await Promise.all([
    prisma.trip.findMany({
      where,
      orderBy: [SORTS[sort], { id: 'asc' }],
      ...pageArgs(page),
      select: {
        id: true, title: true, startDate: true, endDate: true, status: true,
        user: { select: { fullName: true, email: true } },
        _count: { select: { members: { where: { status: 'ACCEPTED' } } } },
      },
    }),
    prisma.trip.count({ where }),
  ])
  return apiSuccess(pageOf<AdminTripRow>(rows.map((t) => ({
    id: t.id,
    title: t.title,
    ownerName: t.user.fullName,
    ownerEmail: t.user.email,
    startDate: t.startDate.toISOString().slice(0, 10),
    endDate: t.endDate.toISOString().slice(0, 10),
    status: t.status,
    memberCount: t._count.members + 1,
  })), total, page))
})
