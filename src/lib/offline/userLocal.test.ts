import { describe, it, expect } from 'vitest'
import { setUserLocal, getUserLocal, pruneUserLocal, USER_LOCAL_MAX_AGE_MS, USER_LOCAL_PREFIX, type StorageLike } from './userLocal'
import { clearAllOffline, pruneOffline } from './offlineStore'

function mem(): StorageLike & { keys(): string[] } {
  const m = new Map<string, string>()
  return {
    get length() { return m.size },
    key: (i) => Array.from(m.keys())[i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    keys: () => Array.from(m.keys()).sort(),
  }
}
const T0 = 1_800_000_000_000
const plan = { plan: { days: [] }, addedIds: ['a1', 'a2'], notice: null }

describe('per-user local data', () => {
  it('a saved AI plan and its added marks come back for the same user and trip only', () => {
    const s = mem()
    setUserLocal('u1', 'ai-plan:tripA', plan, T0, s)
    expect(getUserLocal('u1', 'ai-plan:tripA', { now: T0 + 1000, storage: s })).toEqual(plan)
    expect(getUserLocal('u1', 'ai-plan:tripB', { now: T0, storage: s })).toBeNull() // other trip
    expect(getUserLocal('u2', 'ai-plan:tripA', { now: T0, storage: s })).toBeNull() // other user
  })

  it('the AI plan expires after 7 days, packing templates do not', () => {
    const s = mem()
    setUserLocal('u1', 'ai-plan:tripA', plan, T0, s)
    setUserLocal('u1', 'packing-templates', [{ id: 't' }], T0, s)
    const later = T0 + USER_LOCAL_MAX_AGE_MS + 1
    expect(getUserLocal('u1', 'ai-plan:tripA', { now: later, storage: s })).toBeNull()
    expect(s.keys()).toEqual([`${USER_LOCAL_PREFIX}u1:packing-templates`])
    expect(getUserLocal('u1', 'packing-templates', { now: later, maxAgeMs: null, storage: s })).toEqual([{ id: 't' }])
  })

  it('user change: another user\'s plan and templates are deleted, the current user\'s kept', () => {
    const s = mem()
    setUserLocal('u1', 'ai-plan:tripA', plan, T0, s)
    setUserLocal('u1', 'packing-templates', [1], T0, s)
    setUserLocal('u2', 'packing-templates', [2], T0, s)
    pruneOffline('u2', T0, s) // what OfflineSync runs on sign-in / start
    expect(s.keys()).toEqual([`${USER_LOCAL_PREFIX}u2:packing-templates`])
  })

  it('logout deletes all of it for everyone, plus the old un-namespaced packing key', async () => {
    const s = mem()
    setUserLocal('u1', 'ai-plan:tripA', plan, T0, s)
    setUserLocal('u2', 'packing-templates', [2], T0, s)
    s.setItem('packing_templates_v1', '[{"name":"old"}]')
    s.setItem('theme', 'dark')
    await clearAllOffline(s)
    expect(s.keys()).toEqual(['theme'])
  })

  it('unreadable or mislabelled entries are removed on prune', () => {
    const s = mem()
    s.setItem(`${USER_LOCAL_PREFIX}u1:x`, '{bad')
    s.setItem(`${USER_LOCAL_PREFIX}u1:y`, JSON.stringify({ userId: 'u2', savedAt: T0, value: 1 })) // key says u1, entry says u2
    expect(pruneUserLocal('u1', s)).toBe(2)
  })
})
