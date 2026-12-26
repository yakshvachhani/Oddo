// PATCH  /api/admin/reviews/[reviewId] { hidden } — hide or show again
// DELETE /api/admin/reviews/[reviewId]            — delete for good
// The audit entry keeps the author and place, never the review's text.

import { NextRequest } from 'next/server'
import type { Prisma } from '@prisma/client'
import { requireAdmin, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { runAdminAction, type AuditEntry } from '@/lib/admin/actions'
import type { AuditAction } from '@/lib/admin/types'
import { parseBody } from '@/lib/validation/parseBody'
import { visibilityActionSchema } from '@/lib/validation/admin.schema'

async function load(tx: Prisma.TransactionClient, id: string) {
  const review = await tx.placeReview.findUnique({ where: { id }, include: { user: { select: { email: true } } } })
  if (!review) throw new ApiError(404, 'Review not found.')
  const audit = (action: AuditAction): AuditEntry => ({
    action,
    targetType: 'REVIEW',
    targetId: review.id,
    targetLabel: `Review of ${review.placeName}`,
    details: { author: review.user.email, rating: review.rating },
  })
  return { review, audit }
}

export const PATCH = withErrorHandler(
  async (request: NextRequest, { params }: { params: { reviewId: string } }) => {
    const { userId } = await requireAdmin(request)
    const { hidden } = await parseBody(request, visibilityActionSchema)
    return apiSuccess(await runAdminAction(userId, async (tx) => {
      const { review, audit } = await load(tx, params.reviewId)
      if (Boolean(review.hiddenAt) === hidden) {
        throw new ApiError(409, hidden ? 'This review is already hidden.' : 'This review is already visible.')
      }
      await tx.placeReview.update({ where: { id: review.id }, data: { hiddenAt: hidden ? new Date() : null } })
      return { result: { id: review.id, hidden }, audit: audit(hidden ? 'REVIEW_HIDDEN' : 'REVIEW_SHOWN') }
    }))
  }
)

export const DELETE = withErrorHandler(
  async (request: NextRequest, { params }: { params: { reviewId: string } }) => {
    const { userId } = await requireAdmin(request)
    return apiSuccess(await runAdminAction(userId, async (tx) => {
      const { review, audit } = await load(tx, params.reviewId)
      await tx.placeReview.delete({ where: { id: review.id } })
      return { result: { id: review.id }, audit: audit('REVIEW_DELETED') }
    }))
  }
)
