// ============================================================
// POST /api/photos/upload — Upload a place photo to Supabase Storage
// and persist its metadata (PlacePhoto).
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
import type { PlacePhoto } from '@/types'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic']
const BUCKET = 'trip-photos'

export const POST = withErrorHandler(async (request: NextRequest) => {
  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const placeName = (formData.get('placeName') as string | null)?.trim().slice(0, 200) || 'Visited Place'
  const tripId = (formData.get('tripId') as string | null)?.trim() || null

  const { userId } = tripId
    ? await requireTripOwnership(request, tripId)
    : await requireAuth(request)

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
  const filePath = `${userId}/${tripId ?? 'general'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  const arrayBuffer = await file.arrayBuffer()
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    })

  if (uploadError) {
    throw new ApiError(
      500,
      `Storage upload failed: ${uploadError.message}. Ensure the "${BUCKET}" bucket exists in Supabase Storage.`
    )
  }

  const { data: publicUrlData } = supabase.storage.from(BUCKET).getPublicUrl(filePath)

  const photo = await prisma.placePhoto.create({
    data: {
      userId,
      tripId,
      placeName,
      url: publicUrlData.publicUrl,
      storagePath: filePath,
    },
  })

  const response: PlacePhoto = {
    id: photo.id,
    tripId: photo.tripId,
    placeName: photo.placeName,
    url: photo.url,
    createdAt: photo.createdAt.toISOString(),
  }
  return apiSuccess(response, 201)
})
