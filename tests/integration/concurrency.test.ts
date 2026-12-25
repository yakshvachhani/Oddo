// ============================================================
// "Someone else changed this while you were editing": ifUpdatedAt on every
// edit form's route. Nothing is overwritten on a conflict, and the error is
// recognisable (409 + X-Error-Code: EDIT_CONFLICT).
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase, seedTrip, seedPersonas, type TripFixture, type Persona, type TestSessionData } from './fixtures'

/* eslint-disable @typescript-eslint/no-explicit-any */
let t: TripFixture
let who: Record<Persona, TestSessionData>

beforeEach(async () => {
  await resetDatabase()
  t = await seedTrip('alice')
  who = await seedPersonas(t)
  setSession(null)
})

const tick = () => new Promise((r) => setTimeout(r, 15))

interface Target {
  name: string
  load: () => Promise<{ GET?: any; PATCH: any }>
  params: () => Record<string, string>
  asOwnerOnly?: boolean
  version: () => Promise<string>
  field: () => string // the visible field we edit
  patch: (text: string) => Record<string, unknown>
  read: () => Promise<string | null>
}

const targets: Target[] = [
  {
    name: 'trip details',
    load: () => import('@/app/api/trips/[tripId]/route'),
    params: () => ({ tripId: t.tripId }),
    version: async () => (await prisma.trip.findUniqueOrThrow({ where: { id: t.tripId } })).updatedAt.toISOString(),
    field: () => 'title',
    patch: (text) => ({ title: text }),
    read: async () => (await prisma.trip.findUniqueOrThrow({ where: { id: t.tripId } })).title,
  },
  {
    name: 'itinerary item',
    load: () => import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/items/[itemId]/route'),
    params: () => ({ tripId: t.tripId, dayId: t.day1Id, itemId: t.itemId }),
    version: async () => (await prisma.itineraryItem.findUniqueOrThrow({ where: { id: t.itemId } })).updatedAt.toISOString(),
    field: () => 'title',
    patch: (text) => ({ title: text }),
    read: async () => (await prisma.itineraryItem.findUniqueOrThrow({ where: { id: t.itemId } })).title,
  },
  {
    name: 'itinerary day',
    load: () => import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/route'),
    params: () => ({ tripId: t.tripId, dayId: t.day1Id }),
    version: async () => (await prisma.itineraryDay.findUniqueOrThrow({ where: { id: t.day1Id } })).updatedAt.toISOString(),
    field: () => 'notes',
    patch: (text) => ({ notes: text }),
    read: async () => (await prisma.itineraryDay.findUniqueOrThrow({ where: { id: t.day1Id } })).notes,
  },
  {
    name: 'booking',
    load: () => import('@/app/api/trips/[tripId]/bookings/[bookingId]/route'),
    params: () => ({ tripId: t.tripId, bookingId: t.bookingId }),
    version: async () => (await prisma.booking.findUniqueOrThrow({ where: { id: t.bookingId } })).updatedAt.toISOString(),
    field: () => 'title',
    patch: (text) => ({ title: text }),
    read: async () => (await prisma.booking.findUniqueOrThrow({ where: { id: t.bookingId } })).title,
  },
  {
    name: 'note (own)',
    load: () => import('@/app/api/trips/[tripId]/notes/[noteId]/route'),
    params: () => ({ tripId: t.tripId, noteId: t.noteId }),
    asOwnerOnly: true, // notes are private to their author
    version: async () => (await prisma.travelNote.findUniqueOrThrow({ where: { id: t.noteId } })).updatedAt.toISOString(),
    field: () => 'title',
    patch: (text) => ({ title: text }),
    read: async () => (await prisma.travelNote.findUniqueOrThrow({ where: { id: t.noteId } })).title,
  },
]

const save = async (tg: Target, p: Persona, body: Record<string, unknown>) => {
  const { PATCH } = await tg.load()
  setSession(who[p])
  return call(PATCH, { method: 'PATCH', params: tg.params(), body })
}

describe.each(targets)('$name', (tg) => {
  const editor: Persona = tg.asOwnerOnly ? 'owner' : 'editor'

  it('saves when the version is the one the form opened on, and returns the new version', async () => {
    const v0 = await tg.version()
    await tick()
    const res = await save(tg, 'owner', { ...tg.patch('Mine'), ifUpdatedAt: v0 })
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    expect(await tg.read()).toBe('Mine')
    expect(await tg.version()).not.toBe(v0)
  })

  it('refuses a stale version with 409 EDIT_CONFLICT, overwrites nothing, and the message says what to do', async () => {
    const v0 = await tg.version()
    await tick()
    expect((await save(tg, editor, tg.patch('Theirs'))).status).toBe(200) // someone else saves first
    await tick()
    const res = await save(tg, 'owner', { ...tg.patch('Mine'), ifUpdatedAt: v0 })
    expect(res.status).toBe(409)
    expect(res.headers.get('X-Error-Code')).toBe('EDIT_CONFLICT')
    expect(res.json.error).toMatch(/Someone else changed this/)
    expect(res.json.error).toMatch(/text is still here/)
    expect(await tg.read()).toBe('Theirs')
  })

  it('"Overwrite with mine" (resend without the check) replaces theirs; last write wins as before', async () => {
    const v0 = await tg.version()
    await tick()
    await save(tg, editor, tg.patch('Theirs'))
    await tick()
    expect((await save(tg, 'owner', { ...tg.patch('Mine'), ifUpdatedAt: v0 })).status).toBe(409)
    expect((await save(tg, 'owner', tg.patch('Mine'))).status).toBe(200)
    expect(await tg.read()).toBe('Mine')
  })

  it('of two saves made from the same version exactly one wins', async () => {
    const v0 = await tg.version()
    const { PATCH } = await tg.load()
    setSession(who.owner)
    const results = await Promise.all([
      call(PATCH, { method: 'PATCH', params: tg.params(), body: { ...tg.patch('A'), ifUpdatedAt: v0 } }),
      call(PATCH, { method: 'PATCH', params: tg.params(), body: { ...tg.patch('B'), ifUpdatedAt: v0 } }),
    ])
    expect(results.map((r) => r.status).sort()).toEqual([200, 409])
    expect(['A', 'B']).toContain(await tg.read())
  })

  it('rejects a malformed version with 400', async () => {
    expect((await save(tg, 'owner', { ...tg.patch('x'), ifUpdatedAt: 'yesterday' })).status).toBe(400)
  })

  it('the access rules still come first: viewer 403, pending/removed/outsider 404, nothing changes', async () => {
    const before = await tg.read()
    const v0 = await tg.version()
    const rules: Array<[Persona, number]> = [['viewer', 403], ['pending', 404], ['removed', 404], ['outsider', 404]]
    for (const [p, status] of rules) {
      const res = await save(tg, p, { ...tg.patch('Hacked'), ifUpdatedAt: v0 })
      // notes are scoped to their author: view-level members get 404 for someone else's note
      expect(res.status, p).toBe(tg.asOwnerOnly && p === 'viewer' ? 404 : status)
    }
    expect(await tg.read()).toBe(before)
  })
})

describe('trip dates and the version check together', () => {
  it('a stale save that also changes dates is refused and the days are untouched', async () => {
    const v0 = (await prisma.trip.findUniqueOrThrow({ where: { id: t.tripId } })).updatedAt.toISOString()
    await tick()
    const { PATCH } = await import('@/app/api/trips/[tripId]/route')
    setSession(who.editor)
    await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body: { title: 'Theirs' } })
    await tick()
    setSession(who.owner)
    const res = await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body: { endDate: '2027-06-09', ifUpdatedAt: v0 } })
    expect(res.status).toBe(409)
    expect(await prisma.itineraryDay.count({ where: { tripId: t.tripId } })).toBe(2)
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: t.tripId } })).endDate.toISOString().slice(0, 10)).toBe('2027-06-02')
  })
})

describe('the API hands out the version the forms need', () => {
  it('itinerary GET includes updatedAt for days and items; bookings and notes include it too', async () => {
    const { GET } = await import('@/app/api/trips/[tripId]/itinerary/route')
    setSession(who.editor)
    const res = await call(GET, { method: 'GET', params: { tripId: t.tripId } })
    const day = res.json.data.days[0]
    expect(day.updatedAt).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/)
    expect(day.items[0].updatedAt).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/)
    const bk = await import('@/app/api/trips/[tripId]/bookings/route')
    expect((await call(bk.GET, { method: 'GET', params: { tripId: t.tripId } })).json.data.bookings[0].updatedAt).toBeTruthy()
    const items = await import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/items/route')
    expect((await call(items.GET, { method: 'GET', params: { tripId: t.tripId, dayId: t.day1Id } })).json.data.items[0].updatedAt).toBeTruthy()
  })

  it('the item version a form holds matches the one the save checks (round trip through the API)', async () => {
    const { GET } = await import('@/app/api/trips/[tripId]/itinerary/route')
    const { PATCH } = await import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/items/[itemId]/route')
    setSession(who.editor)
    const v = (await call(GET, { method: 'GET', params: { tripId: t.tripId } })).json.data.days[0].items[0].updatedAt
    const res = await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId, dayId: t.day1Id, itemId: t.itemId }, body: { title: 'Round trip', ifUpdatedAt: v } })
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    expect(res.json.data.updatedAt).not.toBe(v)
  })
})
