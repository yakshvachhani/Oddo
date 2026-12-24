// ============================================================
// GET /api/photos?tripId= — Place photos with short-lived signed URLs.
//   with tripId: ALL photos of that trip, for any member who can view it
//                (owner, editor, viewer).
//   without:     the caller's own photos, minus those from trips they no
//                longer have access to (removed members lose them).
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { requireTripAccess, accessibleTripsWhere } from '@/lib/auth/tripAccess'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { tripPhotoStorage, withSignedUrls } from '@/lib/storage/tripPhotos'

export const GET = withErrorHandler(async (request: NextRequest) => {
  const tripId = new URL(request.url).searchParams.get('tripId')?.trim() || null

  let where
  let userClientOnly = false
  let viewerId: string
  if (tripId) {
    viewerId = (await requireTripAccess(request, tripId, 'view')).userId
    where = { tripId }
  } else {
    const { userId } = await requireAuth(request)
    viewerId = userId
    where = { userId, OR: [{ tripId: null }, { trip: accessibleTripsWhere(userId) }] }
    userClientOnly = true // own files only: no elevated signing needed
  }

  const photos = await prisma.placePhoto.findMany({ where, orderBy: { createdAt: 'desc' }, take: 60 })

  const supabase = await createSupabaseServerClient()
  const { client } = userClientOnly ? { client: supabase } : tripPhotoStorage(supabase)
  return apiSuccess(await withSignedUrls(client, photos, viewerId))
})
