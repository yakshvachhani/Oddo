// ============================================================
// Per-user data kept in this browser (packing templates, the generated AI plan
// and its "added" marks). Every key carries the user id, and all of it is
// deleted on logout and whenever a different user signs in, so nothing is
// shared between people using the same browser.
// ============================================================

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>

export const USER_LOCAL_PREFIX = 'gt_user:v1:'
/** Un-namespaced keys from before this existed: always removed. */
export const LEGACY_USER_KEYS = ['packing_templates_v1']
export const USER_LOCAL_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

interface Entry<T> {
  userId: string
  savedAt: number
  value: T
}

export const userKey = (userId: string, name: string) => `${USER_LOCAL_PREFIX}${userId}:${name}`

function browserStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function allKeys(s: StorageLike): string[] {
  const out: string[] = []
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i)
    if (k) out.push(k)
  }
  return out
}

function parse<T>(raw: string | null): Entry<T> | null {
  if (!raw) return null
  try {
    const e = JSON.parse(raw) as Entry<T>
    return e && typeof e.userId === 'string' && typeof e.savedAt === 'number' && 'value' in e ? e : null
  } catch {
    return null
  }
}

export function setUserLocal<T>(userId: string, name: string, value: T, now = Date.now(), storage: StorageLike | null = browserStorage()): boolean {
  if (!storage) return false
  try {
    storage.setItem(userKey(userId, name), JSON.stringify({ userId, savedAt: now, value } satisfies Entry<T>))
    return true
  } catch {
    return false
  }
}

/** `maxAgeMs: null` = no expiry (packing templates); the default is 7 days. */
export function getUserLocal<T>(
  userId: string,
  name: string,
  opts: { now?: number; maxAgeMs?: number | null; storage?: StorageLike | null } = {}
): T | null {
  const storage = opts.storage === undefined ? browserStorage() : opts.storage
  if (!storage) return null
  const now = opts.now ?? Date.now()
  const maxAge = opts.maxAgeMs === undefined ? USER_LOCAL_MAX_AGE_MS : opts.maxAgeMs
  const k = userKey(userId, name)
  const e = parse<T>(storage.getItem(k))
  if (!e || e.userId !== userId || (maxAge !== null && now - e.savedAt > maxAge)) {
    if (storage.getItem(k) !== null) storage.removeItem(k)
    return null
  }
  return e.value
}

export function removeUserLocal(userId: string, name: string, storage: StorageLike | null = browserStorage()) {
  storage?.removeItem(userKey(userId, name))
}

/** Delete everything that isn't the current user's (all of it when `currentUserId` is null), plus legacy keys and unreadable entries. */
export function pruneUserLocal(currentUserId: string | null, storage: StorageLike | null = browserStorage()): number {
  if (!storage) return 0
  let removed = 0
  for (const k of allKeys(storage)) {
    const legacy = LEGACY_USER_KEYS.includes(k)
    if (!legacy && !k.startsWith(USER_LOCAL_PREFIX)) continue
    const e = legacy ? null : parse<unknown>(storage.getItem(k))
    const keep = e && currentUserId !== null && e.userId === currentUserId && k.startsWith(`${USER_LOCAL_PREFIX}${e.userId}:`)
    if (!keep) {
      storage.removeItem(k)
      removed++
    }
  }
  return removed
}
