// ============================================================
// DELETE /api/photos/[photoId] — Remove a photo's file and record.
// Only the uploader may delete, and for trip photos only while they
// still own the trip.
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireAuth,
  requireTripOwnership,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { TRIP_PHOTOS_BUCKET } from '@/lib/storage/tripPhotos'

export const DELETE = withErrorHandler(
  async (request: NextRequest, { params }: { params: { photoId: string } }) => {
    const { userId } = await requireAuth(request)

    const photo = await prisma.placePhoto.findFirst({ where: { id: params.photoId, userId } })
    if (!photo) throw new ApiError(404, 'Photo not found.')
    if (photo.tripId) await requireTripOwnership(request, photo.tripId)

    const supabase = await createSupabaseServerClient()
    const { error } = await supabase.storage.from(TRIP_PHOTOS_BUCKET).remove([photo.storagePath])
    if (error) throw new ApiError(502, `Could not delete the file: ${error.message}`)

    await prisma.placePhoto.delete({ where: { id: photo.id } })
    return apiSuccess({ id: photo.id })
  }
)
