import { describe, it, expect } from 'vitest'
import { syncOffline, refreshOfflineTrip } from './sync'
import { saveOfflineTrip, listOfflineTrips, OFFLINE_MAX_AGE_MS, type StorageLike } from './offlineStore'
import type { PrintableTrip } from '@/app/api/trips/[tripId]/print/route'

function mem(): StorageLike {
  const m = new Map<string, string>()
  return { get length() { return m.size }, key: (i) => Array.from(m.keys())[i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }
}
const data = (title = 'Paris'): PrintableTrip => ({
  trip: { title, description: null, startDate: '2027-06-01', endDate: '2027-06-02', currency: 'USD', totalBudget: null, myRole: 'VIEWER' },
  days: [], bookings: [], budget: { currency: 'USD', totalBudget: null, totalEstimated: '0', totalPaid: '0', remaining: null, byCategory: {} },
})
const json = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/** Fake server: /api/users/me and per-trip print responses */
function server(opts: { me: Response | 'network'; trips?: Record<string, Response | 'network'> }): typeof fetch {
  return (async (url: string) => {
    const u = String(url)
    const pick = u.startsWith('/api/users/me') ? opts.me : opts.trips?.[u.split('/')[3]] ?? json(404)
    if (pick === 'network') throw new TypeError('Failed to fetch')
    return pick.clone()
  }) as unknown as typeof fetch
}

describe('offline sync', () => {
  it('refreshes saved trips while access holds, and asks for the offline (code-free) payload', async () => {
    const s = mem()
    saveOfflineTrip('u1', 't1', data('Old'), Date.now() - 1000, s)
    let asked = ''
    const f = (async (url: string) => {
      asked = String(url)
      return asked.startsWith('/api/users/me') ? json(200, { data: { id: 'u1' } }) : json(200, { data: data('New') })
    }) as unknown as typeof fetch
    expect(await syncOffline(f, s)).toBe('u1')
    expect(asked).toBe('/api/trips/t1/print?offline=1')
    expect(listOfflineTrips('u1', Date.now(), s)[0].data.trip.title).toBe('New')
  })

  it('deletes a trip when the server says the user no longer has access (404 and 403), keeps the others', async () => {
    const s = mem()
    saveOfflineTrip('u1', 'gone', data(), Date.now(), s)
    saveOfflineTrip('u1', 'demoted', data(), Date.now(), s)
    saveOfflineTrip('u1', 'ok', data(), Date.now(), s)
    const f = server({ me: json(200, { data: { id: 'u1' } }), trips: { gone: json(404), demoted: json(403), ok: json(200, { data: data() }) } })
    await syncOffline(f, s)
    expect(listOfflineTrips('u1', Date.now(), s).map((r) => r.tripId)).toEqual(['ok'])
  })

  it('deletes everything when an admin suspended the account', async () => {
    const suspended = () => new Response('{}', { status: 403, headers: { 'X-Error-Code': 'ACCOUNT_SUSPENDED' } })
    const a = mem()
    saveOfflineTrip('u1', 't1', data(), Date.now(), a)
    await syncOffline(server({ me: suspended() }), a)
    expect(a.length).toBe(0)

    const b = mem()
    saveOfflineTrip('u1', 't1', data(), Date.now(), b)
    saveOfflineTrip('u1', 't2', data(), Date.now(), b)
    await refreshOfflineTrip('u1', 't1', server({ me: json(200), trips: { t1: suspended() } }), b)
    expect(b.length).toBe(0)
  })

  it('deletes everything when the session is gone (401), on /me or on a trip', async () => {
    const a = mem()
    saveOfflineTrip('u1', 't1', data(), Date.now(), a)
    await syncOffline(server({ me: json(401) }), a)
    expect(a.length).toBe(0)

    const b = mem()
    saveOfflineTrip('u1', 't1', data(), Date.now(), b)
    saveOfflineTrip('u1', 't2', data(), Date.now(), b)
    expect(await refreshOfflineTrip('u1', 't1', server({ me: json(200), trips: { t1: json(401) } }), b)).toBe('signed-out')
    expect(b.length).toBe(0)
  })

  it('deletes another user\'s copies when a different user is signed in', async () => {
    const s = mem()
    saveOfflineTrip('u1', 't1', data(), Date.now(), s)
    await syncOffline(server({ me: json(200, { data: { id: 'u2' } }) }), s)
    expect(s.length).toBe(0)
  })

  it('deletes copies older than 7 days even when nothing else changed', async () => {
    const s = mem()
    saveOfflineTrip('u1', 't1', data(), Date.now() - OFFLINE_MAX_AGE_MS - 1000, s)
    await syncOffline(server({ me: json(200, { data: { id: 'u1' } }), trips: { t1: json(200, { data: data() }) } }), s)
    expect(s.length).toBe(0)
  })

  it('keeps everything when the network is down or the server errors', async () => {
    const s = mem()
    saveOfflineTrip('u1', 't1', data(), Date.now(), s)
    expect(await syncOffline(server({ me: 'network' }), s)).toBeNull()
    expect(await syncOffline(server({ me: json(500) }), s)).toBeNull()
    await syncOffline(server({ me: json(200, { data: { id: 'u1' } }), trips: { t1: 'network' } }), s)
    await syncOffline(server({ me: json(200, { data: { id: 'u1' } }), trips: { t1: json(503) } }), s)
    expect(listOfflineTrips('u1', Date.now(), s)).toHaveLength(1)
  })
})
