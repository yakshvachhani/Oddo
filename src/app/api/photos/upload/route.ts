import { NextRequest } from 'next/server'
import { requireAuth, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { createSupabaseServerClient } from '@/lib/supabase/server'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic']

export const POST = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAuth(request)

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const placeName = (formData.get('placeName') as string | null)?.trim() || 'Visited Place'
  const tripId = (formData.get('tripId') as string | null)?.trim() || 'general'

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
  const ext = file.name.split('.').pop() || 'jpg'
  const filePath = `${userId}/${tripId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  const arrayBuffer = await file.arrayBuffer()
  const { error: uploadError } = await supabase.storage
    .from('trip-photos')
    .upload(filePath, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    })

  if (uploadError) {
    throw new ApiError(
      500,
      `Storage upload failed: ${uploadError.message}. Ensure the "trip-photos" bucket exists in Supabase Storage.`
    )
  }

  const { data: publicUrlData } = supabase.storage
    .from('trip-photos')
    .getPublicUrl(filePath)

  return apiSuccess(
    {
      url: publicUrlData.publicUrl,
      path: filePath,
      placeName,
      uploadedAt: new Date().toISOString(),
    },
    201
  )
})
