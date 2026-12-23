// ============================================================
// Feature 8: Supabase Storage Upload Helpers & Validation
// ============================================================
// Validates MIME type, file size, and magic bytes before
// uploading to Supabase Storage buckets (`avatars`, `trip-covers`).
// ============================================================

import crypto from 'crypto'

export const STORAGE_BUCKETS = {
  AVATARS: 'avatars',
  TRIP_COVERS: 'trip-covers',
} as const

export type StorageBucketName = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS]

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number]

const MIME_TO_EXT: Record<AllowedImageMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

export type ImageValidationResult =
  | { ok: true; mimeType: AllowedImageMimeType; extension: string }
  | { ok: false; error: string }

/**
 * Checks leading magic bytes of an image buffer to avoid MIME spoofing.
 */
export function detectImageMimeFromBytes(buffer: Uint8Array): AllowedImageMimeType | null {
  if (buffer.length < 12) return null

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg'
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png'
  }

  // GIF: GIF87a or GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return 'image/gif'
  }

  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp'
  }

  return null
}

/**
 * Validates uploaded image file size, declared MIME type, and actual bytes.
 */
export function validateImageUpload(
  declaredMimeType: string,
  sizeBytes: number,
  bytes: Uint8Array
): ImageValidationResult {
  if (!sizeBytes || sizeBytes <= 0) {
    return { ok: false, error: 'Image file is empty.' }
  }

  if (sizeBytes > MAX_UPLOAD_SIZE_BYTES) {
    return { ok: false, error: 'Image must be 5 MB or smaller.' }
  }

  const normalizedMime = declaredMimeType.toLowerCase()
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(normalizedMime as AllowedImageMimeType)) {
    return {
      ok: false,
      error: 'Unsupported image format. Please upload a JPEG, PNG, WebP, or GIF image.',
    }
  }

  const detectedMime = detectImageMimeFromBytes(bytes)
  if (!detectedMime) {
    return {
      ok: false,
      error: 'File content does not match a valid JPEG, PNG, WebP, or GIF image.',
    }
  }

  return {
    ok: true,
    mimeType: detectedMime,
    extension: MIME_TO_EXT[detectedMime],
  }
}

/**
 * Builds a collision-resistant, path-traversal-safe storage path.
 */
export function buildStorageObjectPath(
  ownerScopeId: string,
  extension: string
): string {
  const safeScope = ownerScopeId.replace(/[^a-zA-Z0-9_-]/g, '')
  const safeExt = extension.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'jpg'
  const random = crypto.randomBytes(6).toString('hex')
  return `${safeScope}/${Date.now()}-${random}.${safeExt}`
}

/**
 * Extracts a storage object path from a Supabase public URL if it belongs
 * to the given bucket. Returns null for external/unrelated URLs.
 */
export function extractStoragePathFromPublicUrl(
  url: string | null | undefined,
  bucket: StorageBucketName
): string | null {
  if (!url) return null
  const marker = `/storage/v1/object/public/${bucket}/`
  const idx = url.indexOf(marker)
  if (idx === -1) return null
  const path = url.slice(idx + marker.length).split('?')[0]
  return path && !path.includes('..') ? path : null
}
