// ============================================================
// POST /api/photos/upload — Upload a place photo to the private
// "trip-photos" bucket and persist its path (PlacePhoto).
// Returns the photo with a short-lived signed URL.
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireAuth,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { enforceRateLimit, PHOTO_UPLOAD_LIMIT } from '@/lib/rateLimit'
import { TRIP_PHOTOS_BUCKET, withSignedUrls } from '@/lib/storage/tripPhotos'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic']

export const POST = withErrorHandler(async (request: NextRequest) => {
  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const placeName = (formData.get('placeName') as string | null)?.trim().slice(0, 200) || 'Visited Place'
  const tripId = (formData.get('tripId') as string | null)?.trim() || null

  const { userId } = tripId
    ? await requireTripAccess(request, tripId, 'edit')
    : await requireAuth(request)

  await enforceRateLimit(userId, PHOTO_UPLOAD_LIMIT)

  if (!file) {
    throw new ApiError(400, 'Please select an image file to upload.')
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new ApiError(400, 'Only JPEG, PNG, WebP, and HEIC images are supported.')
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new ApiError(400, 'Image size must be 5MB or less.')
  }

  const supabase = await createSupabaseServerClient()
  const ext = (file.name.split('.').pop() || 'jpg').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'jpg'
  // First folder must be the caller's id: storage policies enforce it
  const storagePath = `${userId}/${tripId ?? 'general'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from(TRIP_PHOTOS_BUCKET)
    .upload(storagePath, await file.arrayBuffer(), { contentType: file.type, upsert: false })

  if (uploadError) {
    throw new ApiError(500, `Storage upload failed: ${uploadError.message}`)
  }

  const photo = await prisma.placePhoto.create({
    data: { userId, tripId, placeName, storagePath },
  })

  const [signed] = await withSignedUrls(supabase, [photo], userId) // the uploader signs their own file
  return apiSuccess(signed, 201)
})
