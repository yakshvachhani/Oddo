// ============================================================
// GET /api/photos?tripId= — The caller's place photos, with short-lived
// signed URLs. With tripId, trip ownership is checked first.
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, requireTripOwnership, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { withSignedUrls } from '@/lib/storage/tripPhotos'

export const GET = withErrorHandler(async (request: NextRequest) => {
  const tripId = new URL(request.url).searchParams.get('tripId')?.trim() || null
  const { userId } = tripId
    ? await requireTripOwnership(request, tripId)
    : await requireAuth(request)

  const photos = await prisma.placePhoto.findMany({
    // Always scope to the caller, even within an owned trip
    where: tripId ? { tripId, userId } : { userId },
    orderBy: { createdAt: 'desc' },
    take: 60,
  })

  const supabase = await createSupabaseServerClient()
  return apiSuccess(await withSignedUrls(supabase, photos))
})
