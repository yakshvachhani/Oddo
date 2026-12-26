// ============================================================
// GET  /api/reviews?placeName= — Latest community reviews (optionally filtered)
// POST /api/reviews            — Post a review
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireUser, requireAuth, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { reviewSchema } from '@/lib/validation/tripModules.schema'
import type { CommunityReview } from '@/types'

function serializeReview(r: {
  id: string; userId: string; authorName: string; placeName: string
  rating: number; comment: string; photoUrl: string | null; createdAt: Date
}): CommunityReview {
  return { ...r, createdAt: r.createdAt.toISOString() }
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAuth(request)
  const placeName = new URL(request.url).searchParams.get('placeName')?.trim()

  const reviews = await prisma.placeReview.findMany({
    where: {
      hiddenAt: null, // hidden by an admin
      ...(placeName ? { placeName: { contains: placeName, mode: 'insensitive' } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return apiSuccess(reviews.map(serializeReview))
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const { userId, user } = await requireUser(request)
  const data = await parseBody(request, reviewSchema)

  const review = await prisma.placeReview.create({
    data: {
      userId,
      authorName: user.fullName || user.email.split('@')[0] || 'Traveler',
      placeName: data.placeName,
      rating: data.rating,
      comment: data.comment,
      photoUrl: data.photoUrl ?? null,
    },
  })

  return apiSuccess(serializeReview(review), 201)
})
