import { describe, it, expect } from 'vitest'
import {
  saveOfflineTrip, getOfflineTrip, listOfflineTrips, pruneOffline, clearAllOffline, removeOfflineTrip,
  OFFLINE_MAX_AGE_MS, OFFLINE_PREFIX, type StorageLike,
} from './offlineStore'
import type { PrintableTrip } from '@/app/api/trips/[tripId]/print/route'

function memoryStorage(): StorageLike & { dump(): Record<string, string> } {
  const m = new Map<string, string>()
  return {
    get length() { return m.size },
    key: (i) => Array.from(m.keys())[i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    dump: () => Object.fromEntries(m),
  }
}

const trip = (code: string | null = 'SECRET1'): PrintableTrip => ({
  trip: { title: 'Paris', description: null, startDate: '2027-06-01', endDate: '2027-06-02', currency: 'USD', totalBudget: null, myRole: 'EDITOR' },
  days: [], budget: { currency: 'USD', totalBudget: null, totalEstimated: '0', totalPaid: '0', remaining: null, byCategory: {} },
  bookings: [{ type: 'HOTEL', title: 'Hotel', provider: null, confirmationNumber: code, startDateTime: '2027-06-01T10:00', endDateTime: null, location: null }],
})

const T0 = 1_800_000_000_000

describe('offline store', () => {
  it('saves and reads back a trip, always without booking codes (any role)', () => {
    const s = memoryStorage()
    expect(saveOfflineTrip('u1', 't1', trip(), T0, s)).toBe(true)
    expect(JSON.stringify(s.dump())).not.toContain('SECRET1')
    expect(getOfflineTrip('u1', 't1', T0 + 1000, s)?.data.bookings[0].confirmationNumber).toBeNull()
    // even if something wrote a code into storage by hand, reading strips it
    s.setItem(`${OFFLINE_PREFIX}u1:t2`, JSON.stringify({ userId: 'u1', tripId: 't2', savedAt: T0, data: trip('LEAKED99') }))
    expect(getOfflineTrip('u1', 't2', T0, s)?.data.bookings[0].confirmationNumber).toBeNull()
  })

  it('expires after 7 days and deletes the copy', () => {
    const s = memoryStorage()
    saveOfflineTrip('u1', 't1', trip(), T0, s)
    expect(getOfflineTrip('u1', 't1', T0 + OFFLINE_MAX_AGE_MS, s)).not.toBeNull()
    expect(getOfflineTrip('u1', 't1', T0 + OFFLINE_MAX_AGE_MS + 1, s)).toBeNull()
    expect(s.length).toBe(0)
  })

  it('another user never reads the copy; pruning on user change removes it', () => {
    const s = memoryStorage()
    saveOfflineTrip('u1', 't1', trip(), T0, s)
    expect(getOfflineTrip('u2', 't1', T0, s)).toBeNull()
    saveOfflineTrip('u2', 't9', trip(), T0, s)
    expect(pruneOffline('u2', T0, s)).toBe(1)
    expect(listOfflineTrips('u2', T0, s).map((r) => r.tripId)).toEqual(['t9'])
    expect(s.dump()[`${OFFLINE_PREFIX}u1:t1`]).toBeUndefined()
  })

  it('pruning also removes expired copies, tampered keys and the old unsafe cache', () => {
    const s = memoryStorage()
    saveOfflineTrip('u1', 'old', trip(), T0 - OFFLINE_MAX_AGE_MS - 5, s)
    saveOfflineTrip('u1', 'fresh', trip(), T0, s)
    s.setItem('trip_offline_cache_abc', JSON.stringify({ bookings: [{ confirmationNumber: 'OLD123' }], documents: [{ title: 'Passport' }] }))
    s.setItem(`${OFFLINE_PREFIX}u1:moved`, JSON.stringify({ userId: 'u1', tripId: 'other', savedAt: T0, data: trip() }))
    s.setItem(`${OFFLINE_PREFIX}u1:garbage`, '{not json')
    s.setItem('unrelated', 'keep me')
    expect(pruneOffline('u1', T0, s)).toBe(4)
    expect(Object.keys(s.dump()).sort()).toEqual([`${OFFLINE_PREFIX}u1:fresh`, 'unrelated'].sort())
  })

  it('logout (clearAll) removes every copy for every user and the legacy cache, and nothing else', async () => {
    const s = memoryStorage()
    saveOfflineTrip('u1', 't1', trip(), T0, s)
    saveOfflineTrip('u2', 't2', trip(), T0, s)
    s.setItem('trip_offline_cache_x', '{}')
    s.setItem('unrelated', 'keep me')
    await clearAllOffline(s)
    expect(Object.keys(s.dump())).toEqual(['unrelated'])
  })

  it('removing a trip (access revoked) deletes just that trip', () => {
    const s = memoryStorage()
    saveOfflineTrip('u1', 't1', trip(), T0, s)
    saveOfflineTrip('u1', 't2', trip(), T0, s)
    removeOfflineTrip('u1', 't1', s)
    expect(listOfflineTrips('u1', T0, s).map((r) => r.tripId)).toEqual(['t2'])
  })

  it('a full or blocked storage does not throw', () => {
    const s = memoryStorage()
    s.setItem = () => { throw new Error('QuotaExceededError') }
    expect(saveOfflineTrip('u1', 't1', trip(), T0, s)).toBe(false)
    expect(saveOfflineTrip('u1', 't1', trip(), T0, null)).toBe(false)
  })
})
