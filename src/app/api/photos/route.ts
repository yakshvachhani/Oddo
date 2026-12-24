// ============================================================
// GET /api/photos?tripId= — The caller's uploaded place photos
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, requireTripOwnership, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import type { PlacePhoto } from '@/types'

export const GET = withErrorHandler(async (request: NextRequest) => {
  const tripId = new URL(request.url).searchParams.get('tripId')?.trim() || null
  const { userId } = tripId
    ? await requireTripOwnership(request, tripId)
    : await requireAuth(request)

  const photos = await prisma.placePhoto.findMany({
    where: tripId ? { tripId } : { userId },
    orderBy: { createdAt: 'desc' },
    take: 60,
  })

  const response: PlacePhoto[] = photos.map((p) => ({
    id: p.id,
    tripId: p.tripId,
    placeName: p.placeName,
    url: p.url,
    createdAt: p.createdAt.toISOString(),
  }))
  return apiSuccess(response)
})
