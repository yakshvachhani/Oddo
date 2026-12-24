// ============================================================
// Private "trip-photos" bucket helpers.
// The DB stores only object paths; callers get short-lived signed URLs,
// created with the caller's own session so storage RLS applies too.
// ============================================================

import { ApiError } from '@/lib/auth/helpers'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import type { PlacePhoto } from '@/types'

export const TRIP_PHOTOS_BUCKET = 'trip-photos'
export const SIGNED_URL_TTL_SECONDS = 300

type StorageClient = {
  storage: {
    from: (bucket: string) => {
      remove?: (paths: string[]) => Promise<{ data: unknown; error: { message: string } | null }>
      createSignedUrls: (
        paths: string[],
        expiresIn: number
      ) => Promise<{ data: Array<{ path: string | null; signedUrl: string | null; error: string | null }> | null; error: { message: string } | null }>
    }
  }
}

/**
 * Storage client for signing/deleting trip photos. Call ONLY after the caller's
 * access to the trip was verified (requireTripAccess). Uses the server-only
 * service-role client so members can see each other's photos while the bucket
 * stays private; falls back to the caller's own session (which storage RLS
 * limits to their own folder) when the key isn't configured.
 */
export function tripPhotoStorage<T extends StorageClient>(userClient: T): { client: StorageClient; elevated: boolean } {
  const admin = createSupabaseAdminClient()
  return admin ? { client: admin as unknown as StorageClient, elevated: true } : { client: userClient, elevated: false }
}

type PhotoRow = { id: string; userId: string; tripId: string | null; placeName: string; storagePath: string; createdAt: Date }

/** Attach fresh signed URLs to photo rows (one storage round-trip). */
export async function withSignedUrls(
  supabase: StorageClient,
  rows: PhotoRow[],
  viewerId?: string
): Promise<PlacePhoto[]> {
  if (rows.length === 0) return []
  const { data, error } = await supabase.storage
    .from(TRIP_PHOTOS_BUCKET)
    .createSignedUrls(rows.map((r) => r.storagePath), SIGNED_URL_TTL_SECONDS)
  if (error || !data) throw new ApiError(502, `Could not sign photo URLs: ${error?.message ?? 'no data'}`)

  const byPath = new Map(data.map((d) => [d.path, d]))
  const expiresAt = new Date(Date.now() + SIGNED_URL_TTL_SECONDS * 1000).toISOString()
  return rows.map((r) => {
    const signed = byPath.get(r.storagePath)
    return {
      id: r.id,
      tripId: r.tripId,
      uploadedByMe: r.userId === viewerId,
      placeName: r.placeName,
      url: signed && !signed.error ? signed.signedUrl : null,
      urlExpiresAt: expiresAt,
      createdAt: r.createdAt.toISOString(),
    }
  })
}
