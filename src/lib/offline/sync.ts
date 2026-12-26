// ============================================================
// Keeps offline copies honest whenever the app is online:
//   not signed in (401), or the account is suspended → delete everything
//   a different user is signed in → delete the other user's copies
//   server says no access (403/404) for a saved trip → delete that copy
//   otherwise refresh the copy (which also restarts its 7 days)
// A network failure changes nothing: offline is exactly when copies are needed.
// ============================================================

import type { PrintableTrip } from '@/app/api/trips/[tripId]/print/route'
import {
  clearAllOffline, listOfflineTrips, pruneOffline, removeOfflineTrip, saveOfflineTrip, type StorageLike,
} from '@/lib/offline/offlineStore'

type Fetch = typeof fetch

const isSuspended = (res: Response) => res.status === 403 && res.headers?.get('X-Error-Code') === 'ACCOUNT_SUSPENDED'

export type RefreshResult = 'saved' | 'removed' | 'signed-out' | 'unreachable'

/** Fetch the offline-safe (no booking codes) trip data and store it. */
export async function refreshOfflineTrip(userId: string, tripId: string, fetchFn: Fetch = fetch, storage?: StorageLike | null): Promise<RefreshResult> {
  let res: Response
  try {
    res = await fetchFn(`/api/trips/${tripId}/print?offline=1`, { credentials: 'same-origin' })
  } catch {
    return 'unreachable'
  }
  if (res.status === 401 || isSuspended(res)) {
    await clearAllOffline(storage)
    return 'signed-out'
  }
  if (res.status === 403 || res.status === 404) {
    removeOfflineTrip(userId, tripId, storage)
    return 'removed'
  }
  if (!res.ok) return 'unreachable'
  try {
    const json = (await res.json()) as { data?: PrintableTrip }
    if (!json.data) return 'unreachable'
    return saveOfflineTrip(userId, tripId, json.data, Date.now(), storage) ? 'saved' : 'unreachable'
  } catch {
    return 'unreachable'
  }
}

/** Run on app start, when the connection returns, and after sign-in. Returns the signed-in user id (or null). */
export async function syncOffline(fetchFn: Fetch = fetch, storage?: StorageLike | null): Promise<string | null> {
  let res: Response
  try {
    res = await fetchFn('/api/users/me', { credentials: 'same-origin' })
  } catch {
    return null // offline: keep whatever is saved
  }
  if (res.status === 401 || isSuspended(res)) {
    await clearAllOffline(storage)
    return null
  }
  if (!res.ok) return null
  const userId = ((await res.json().catch(() => null)) as { data?: { id?: string } } | null)?.data?.id
  if (!userId) return null

  pruneOffline(userId, Date.now(), storage)
  for (const saved of listOfflineTrips(userId, Date.now(), storage)) {
    await refreshOfflineTrip(userId, saved.tripId, fetchFn, storage)
  }
  return userId
}
