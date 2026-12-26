// GET /api/admin/reviews — every community review, including hidden ones.

import { NextRequest } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAdmin, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { hiddenFilter, like, pageArgs, pageOf, parseQuery } from '@/lib/admin/http'
import type { AdminReviewRow } from '@/lib/admin/types'
import { reviewListSchema } from '@/lib/validation/admin.schema'

const SORTS: Record<string, Prisma.PlaceReviewOrderByWithRelationInput> = {
  newest: { createdAt: 'desc' },
  oldest: { createdAt: 'asc' },
  lowest: { rating: 'asc' },
  highest: { rating: 'desc' },
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAdmin(request)
  const { q, page, visibility, sort } = parseQuery(request, reviewListSchema)
  const where: Prisma.PlaceReviewWhereInput = {
    ...hiddenFilter(visibility),
    ...(q ? { OR: [{ placeName: like(q) }, { authorName: like(q) }, { comment: like(q) }, { user: { is: { email: like(q) } } }] } : {}),
  }
  const [rows, total] = await Promise.all([
    prisma.placeReview.findMany({
      where,
      orderBy: [SORTS[sort], { createdAt: 'desc' }, { id: 'asc' }],
      ...pageArgs(page),
      include: { user: { select: { email: true } } },
    }),
    prisma.placeReview.count({ where }),
  ])
  return apiSuccess(pageOf<AdminReviewRow>(rows.map((r) => ({
    id: r.id,
    authorName: r.authorName,
    authorEmail: r.user.email,
    placeName: r.placeName,
    rating: r.rating,
    comment: r.comment,
    photoUrl: r.photoUrl,
    hiddenAt: r.hiddenAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
  })), total, page))
})
