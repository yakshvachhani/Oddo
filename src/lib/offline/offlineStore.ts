// ============================================================
// Offline copies of trips, kept in this browser only.
//   - Opt-in per device and per trip: nothing is saved unless the user asks.
//   - Read-only: it is the same data as the printable itinerary, nothing more
//     (no notes, no documents, no per-person money, and never booking codes,
//     whatever the user's role).
//   - Gone on logout, when a different user signs in, after 7 days, and when
//     the server says this user no longer has access.
// Pure functions over a Storage-like object so they can be unit tested.
// ============================================================

import type { PrintableTrip } from '@/app/api/trips/[tripId]/print/route'
import { pruneUserLocal } from '@/lib/offline/userLocal'

export const OFFLINE_PREFIX = 'gt_offline:v1:'
/** The old "Save Offline" button stored full bookings and documents here, never cleared. */
export const LEGACY_PREFIXES = ['trip_offline_cache_']
export const OFFLINE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>

export interface SavedTrip {
  userId: string
  tripId: string
  savedAt: number
  data: PrintableTrip
}

const keyFor = (userId: string, tripId: string) => `${OFFLINE_PREFIX}${userId}:${tripId}`

function browserStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function keys(storage: StorageLike): string[] {
  const out: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (k) out.push(k)
  }
  return out
}

/** Whatever the role, an offline copy never holds booking confirmation codes. */
export function stripForOffline(data: PrintableTrip): PrintableTrip {
  return { ...data, bookings: data.bookings.map((b) => ({ ...b, confirmationNumber: null })) }
}

export function saveOfflineTrip(userId: string, tripId: string, data: PrintableTrip, now = Date.now(), storage: StorageLike | null = browserStorage()): boolean {
  if (!storage) return false
  try {
    const record: SavedTrip = { userId, tripId, savedAt: now, data: stripForOffline(data) }
    storage.setItem(keyFor(userId, tripId), JSON.stringify(record))
    return true
  } catch {
    return false // storage full or blocked
  }
}

function parse(raw: string | null): SavedTrip | null {
  if (!raw) return null
  try {
    const r = JSON.parse(raw) as SavedTrip
    return r && typeof r.userId === 'string' && typeof r.tripId === 'string' && typeof r.savedAt === 'number' && r.data ? r : null
  } catch {
    return null
  }
}

/** The saved copy for this user and trip, or null (an expired or unreadable copy is deleted). */
export function getOfflineTrip(userId: string, tripId: string, now = Date.now(), storage: StorageLike | null = browserStorage()): SavedTrip | null {
  if (!storage) return null
  const k = keyFor(userId, tripId)
  const rec = parse(storage.getItem(k))
  if (!rec || rec.userId !== userId || rec.tripId !== tripId || now - rec.savedAt > OFFLINE_MAX_AGE_MS || rec.savedAt > now + 60_000) {
    storage.removeItem(k)
    return null
  }
  return { ...rec, data: stripForOffline(rec.data) }
}

export function removeOfflineTrip(userId: string, tripId: string, storage: StorageLike | null = browserStorage()) {
  storage?.removeItem(keyFor(userId, tripId))
}

export function listOfflineTrips(userId: string, now = Date.now(), storage: StorageLike | null = browserStorage()): SavedTrip[] {
  if (!storage) return []
  const out: SavedTrip[] = []
  for (const k of keys(storage).filter((k) => k.startsWith(`${OFFLINE_PREFIX}${userId}:`))) {
    const rec = getOfflineTrip(userId, k.slice(`${OFFLINE_PREFIX}${userId}:`.length), now, storage)
    if (rec) out.push(rec)
  }
  return out
}

/** Remove everything saved by anyone else, expired copies, the legacy cache, and other users' local data. Returns how many entries were removed. */
export function pruneOffline(currentUserId: string | null, now = Date.now(), storage: StorageLike | null = browserStorage()): number {
  if (!storage) return 0
  let removed = pruneUserLocal(currentUserId, storage) // packing templates, saved AI plan, ...
  for (const k of keys(storage)) {
    const legacy = LEGACY_PREFIXES.some((p) => k.startsWith(p))
    if (!legacy && !k.startsWith(OFFLINE_PREFIX)) continue
    const rec = legacy ? null : parse(storage.getItem(k))
    const keep = rec && currentUserId !== null && rec.userId === currentUserId && k === keyFor(rec.userId, rec.tripId) && now - rec.savedAt <= OFFLINE_MAX_AGE_MS
    if (!keep) {
      storage.removeItem(k)
      removed++
    }
  }
  return removed
}

/** Logout: delete every offline copy (and the legacy cache) plus anything the service worker cached. */
export async function clearAllOffline(storage: StorageLike | null = browserStorage()): Promise<void> {
  pruneOffline(null, Date.now(), storage)
  try {
    if (typeof caches !== 'undefined') {
      for (const name of await caches.keys()) if (name.startsWith('gt-offline-')) await caches.delete(name)
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      for (const reg of await navigator.serviceWorker.getRegistrations()) await reg.unregister()
    }
  } catch {
    // best effort: localStorage is already cleared
  }
}

/** Offline copy of a trip for whoever is signed in on this device (used when the network is down). */
export function findOfflineTripForDevice(tripId: string, now = Date.now(), storage: StorageLike | null = browserStorage()): SavedTrip | null {
  if (!storage) return null
  for (const k of keys(storage)) {
    if (!k.startsWith(OFFLINE_PREFIX) || !k.endsWith(`:${tripId}`)) continue
    const rec = parse(storage.getItem(k))
    if (rec) return getOfflineTrip(rec.userId, tripId, now, storage)
  }
  return null
}

/** Revoked access / sign-out seen while looking at this trip: delete the copy whoever saved it. */
export function removeOfflineTripForDevice(tripId: string, storage: StorageLike | null = browserStorage()) {
  if (!storage) return
  for (const k of keys(storage)) if (k.startsWith(OFFLINE_PREFIX) && k.endsWith(`:${tripId}`)) storage.removeItem(k)
}
