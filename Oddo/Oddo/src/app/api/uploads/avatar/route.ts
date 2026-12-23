// ============================================================
// POST /api/uploads/avatar — Upload authenticated user's avatar
// Feature 8: Supabase Storage upload (`avatars` bucket)
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireUser,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from '@/lib/supabase/server'
import {
  STORAGE_BUCKETS,
  validateImageUpload,
  buildStorageObjectPath,
  extractStoragePathFromPublicUrl,
} from '@/lib/storage/upload'
import type { UserProfile } from '@/types'

function getStorageClient() {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return createSupabaseAdminClient()
  }
  return null
}

export const POST = withErrorHandler(async (request: NextRequest) => {
  const { userId, user } = await requireUser(request)

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    throw new ApiError(500, 'Supabase Storage is not configured on this server.')
  }

  const formData = await request.formData()
  const file = formData.get('file')

  if (!(file instanceof File)) {
    throw new ApiError(400, 'Please select an image file to upload.')
  }

  const arrayBuffer = await file.arrayBuffer()
  const bytes = new Uint8Array(arrayBuffer)
  const validation = validateImageUpload(file.type, file.size, bytes)
  if (!validation.ok) {
    throw new ApiError(400, validation.error)
  }

  const objectPath = buildStorageObjectPath(userId, validation.extension)
  const supabase = getStorageClient() ?? (await createSupabaseServerClient())

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKETS.AVATARS)
    .upload(objectPath, bytes, {
      contentType: validation.mimeType,
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) {
    throw new ApiError(
      502,
      `Failed to upload avatar: ${uploadError.message}. Ensure the "${STORAGE_BUCKETS.AVATARS}" bucket exists.`
    )
  }

  const { data: publicUrlData } = supabase.storage
    .from(STORAGE_BUCKETS.AVATARS)
    .getPublicUrl(objectPath)

  const publicUrl = publicUrlData.publicUrl

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl: publicUrl },
  })

  // Best-effort cleanup of previous avatar in the same bucket
  const previousPath = extractStoragePathFromPublicUrl(user.avatarUrl, STORAGE_BUCKETS.AVATARS)
  if (previousPath && previousPath.startsWith(`${userId}/`) && previousPath !== objectPath) {
    await supabase.storage.from(STORAGE_BUCKETS.AVATARS).remove([previousPath]).catch(() => {})
  }

  const profile: UserProfile = {
    id: updated.id,
    email: updated.email,
    fullName: updated.fullName,
    avatarUrl: updated.avatarUrl,
    bio: updated.bio,
    preferredCurrency: updated.preferredCurrency as UserProfile['preferredCurrency'],
    isAdmin: updated.isAdmin,
    createdAt: updated.createdAt.toISOString(),
  }

  return apiSuccess({ url: publicUrl, path: objectPath, profile }, 201)
})
