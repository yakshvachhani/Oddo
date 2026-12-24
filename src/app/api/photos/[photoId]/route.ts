// ============================================================
// DELETE /api/photos/[photoId] — Remove a photo's file and record.
// Trip photos: the uploader (while they can still edit the trip) or the owner.
// Photos without a trip: the uploader only.
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { TRIP_PHOTOS_BUCKET, tripPhotoStorage } from '@/lib/storage/tripPhotos'

export const DELETE = withErrorHandler(
  async (request: NextRequest, { params }: { params: { photoId: string } }) => {
    const { userId } = await requireAuth(request)

    const photo = await prisma.placePhoto.findUnique({ where: { id: params.photoId } })
    if (!photo) throw new ApiError(404, 'Photo not found.')

    if (photo.tripId) {
      const { role } = await requireTripAccess(request, photo.tripId, 'edit')
      if (role !== 'OWNER' && photo.userId !== userId) {
        throw new ApiError(403, 'You can only delete photos you uploaded.')
      }
    } else if (photo.userId !== userId) {
      throw new ApiError(404, 'Photo not found.')
    }

    const supabase = await createSupabaseServerClient()
    const { client, elevated } = tripPhotoStorage(supabase)
    if (photo.userId !== userId && !elevated) {
      throw new ApiError(503, "Deleting other people's photos needs server storage access, which isn't configured.")
    }
    const { error } = await client.storage.from(TRIP_PHOTOS_BUCKET).remove!([photo.storagePath])
    if (error) throw new ApiError(502, `Could not delete the file: ${error.message}`)

    await prisma.placePhoto.delete({ where: { id: photo.id } })
    return apiSuccess({ id: photo.id })
  }
)
