// GET /api/admin/users — search, filter, sort, 25 per page.

import { NextRequest } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAdmin, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { like, pageArgs, pageOf, parseQuery } from '@/lib/admin/http'
import type { AdminUserRow } from '@/lib/admin/types'
import { userListSchema } from '@/lib/validation/admin.schema'

const FILTERS: Record<string, Prisma.UserWhereInput> = {
  all: {},
  active: { suspendedAt: null },
  suspended: { suspendedAt: { not: null } },
  admins: { isAdmin: true },
}

const SORTS: Record<string, Prisma.UserOrderByWithRelationInput> = {
  newest: { createdAt: 'desc' },
  oldest: { createdAt: 'asc' },
  name: { fullName: { sort: 'asc', nulls: 'last' } },
  trips: { trips: { _count: 'desc' } },
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAdmin(request)
  const { q, page, filter, sort } = parseQuery(request, userListSchema)
  const where: Prisma.UserWhereInput = {
    ...FILTERS[filter],
    ...(q ? { OR: [{ email: like(q) }, { fullName: like(q) }] } : {}),
  }
  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [SORTS[sort], { id: 'asc' }],
      ...pageArgs(page),
      select: {
        id: true, email: true, fullName: true, isAdmin: true, suspendedAt: true, createdAt: true,
        _count: { select: { trips: true } },
      },
    }),
    prisma.user.count({ where }),
  ])
  return apiSuccess(pageOf<AdminUserRow>(rows.map(({ _count, ...u }) => ({
    ...u,
    suspendedAt: u.suspendedAt?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
    tripCount: _count.trips,
    isMe: u.id === userId,
  })), total, page))
})
