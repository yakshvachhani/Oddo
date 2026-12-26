// ============================================================
// Role × route matrix. Personas (see seedPersonas): owner, editor, viewer,
// pending invitee (incl. legacy list-only), removed member, outsider.
//   allowed                     → 2xx and the change happens
//   member below required level → 403, nothing changes
//   no access (pending / removed / outsider) → 404, nothing changes
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession, setAdminEnabled, fakeBucket } from './session'
import { call, callForm, resetDatabase, seedTrip, seedPersonas, type TripFixture, type Persona, type TestSessionData } from './fixtures'

type Mod = Record<string, any>
const R = {
  trip: () => import('@/app/api/trips/[tripId]/route'),
  itinerary: () => import('@/app/api/trips/[tripId]/itinerary/route'),
  applyPlan: () => import('@/app/api/trips/[tripId]/itinerary/apply-plan/route'),
  day: () => import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/route'),
  dayItems: () => import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/items/route'),
  item: () => import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/items/[itemId]/route'),
  budget: () => import('@/app/api/trips/[tripId]/budget/route'),
  budgetItem: () => import('@/app/api/trips/[tripId]/budget/[itemId]/route'),
  bookings: () => import('@/app/api/trips/[tripId]/bookings/route'),
  booking: () => import('@/app/api/trips/[tripId]/bookings/[bookingId]/route'),
  documents: () => import('@/app/api/trips/[tripId]/documents/route'),
  document: () => import('@/app/api/trips/[tripId]/documents/[documentId]/route'),
  notes: () => import('@/app/api/trips/[tripId]/notes/route'),
  note: () => import('@/app/api/trips/[tripId]/notes/[noteId]/route'),
  packing: () => import('@/app/api/trips/[tripId]/packing/route'),
  packingItem: () => import('@/app/api/trips/[tripId]/packing/[itemId]/route'),
  journal: () => import('@/app/api/trips/[tripId]/journal/route'),
  journalEntry: () => import('@/app/api/trips/[tripId]/journal/[entryId]/route'),
  members: () => import('@/app/api/trips/[tripId]/members/route'),
  member: () => import('@/app/api/trips/[tripId]/members/[memberId]/route'),
  memberInvite: () => import('@/app/api/trips/[tripId]/members/[memberId]/invite/route'),
  expenses: () => import('@/app/api/trips/[tripId]/expenses/route'),
  split: () => import('@/app/api/trips/[tripId]/expenses/splits/[splitId]/route'),
  share: () => import('@/app/api/trips/[tripId]/share/route'),
  photos: () => import('@/app/api/photos/route'),
  photoUpload: () => import('@/app/api/photos/upload/route'),
  photo: () => import('@/app/api/photos/[photoId]/route'),
  ai: () => import('@/app/api/ai/assistant/route'),
} satisfies Record<string, () => Promise<Mod>>

type Level = 'view' | 'edit' | 'owner'
type Case = {
  name: string
  route: keyof typeof R
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  level: Level
  params: (t: TripFixture) => Record<string, string>
  body?: (t: TripFixture) => unknown
  path?: (t: TripFixture) => string
  /** Personas for which the result differs from the level rule (record belongs to someone else, etc.) */
  override?: Partial<Record<Persona, number>>
  form?: boolean
}

const trip = (t: TripFixture) => ({ tripId: t.tripId })
const C = (c: Case) => c
const CASES: Case[] = [
  C({ name: 'GET trip', route: 'trip', method: 'GET', level: 'view', params: trip }),
  C({ name: 'PATCH trip', route: 'trip', method: 'PATCH', level: 'edit', params: trip, body: () => ({ title: 'Renamed' }) }),
  C({ name: 'DELETE trip', route: 'trip', method: 'DELETE', level: 'owner', params: trip }),
  C({ name: 'GET itinerary', route: 'itinerary', method: 'GET', level: 'view', params: trip }),
  C({ name: 'POST apply-plan', route: 'applyPlan', method: 'POST', level: 'edit', params: trip,
    body: () => ({ mode: 'APPEND', days: [{ dayNumber: 1, items: [{ title: 'Injected', category: 'OTHER' }] }] }) }),
  C({ name: 'PATCH day', route: 'day', method: 'PATCH', level: 'edit', params: (t) => ({ ...trip(t), dayId: t.day1Id }), body: () => ({ notes: 'edited' }) }),
  C({ name: 'DELETE day', route: 'day', method: 'DELETE', level: 'edit', params: (t) => ({ ...trip(t), dayId: t.day2Id }) }),
  C({ name: 'GET day items', route: 'dayItems', method: 'GET', level: 'view', params: (t) => ({ ...trip(t), dayId: t.day1Id }) }),
  C({ name: 'POST day item', route: 'dayItems', method: 'POST', level: 'edit', params: (t) => ({ ...trip(t), dayId: t.day1Id }), body: () => ({ title: 'New', category: 'OTHER' }) }),
  C({ name: 'PATCH item', route: 'item', method: 'PATCH', level: 'edit', params: (t) => ({ ...trip(t), dayId: t.day1Id, itemId: t.itemId }), body: () => ({ title: 'Edited' }) }),
  C({ name: 'DELETE item', route: 'item', method: 'DELETE', level: 'edit', params: (t) => ({ ...trip(t), dayId: t.day1Id, itemId: t.itemId }) }),
  C({ name: 'GET budget', route: 'budget', method: 'GET', level: 'view', params: trip }),
  C({ name: 'POST budget', route: 'budget', method: 'POST', level: 'edit', params: trip, body: () => ({ category: 'FOOD', label: 'x', amount: 5 }) }),
  C({ name: 'PATCH budget item', route: 'budgetItem', method: 'PATCH', level: 'edit', params: (t) => ({ ...trip(t), itemId: t.expenseId }), body: () => ({ label: 'Edited' }) }),
  C({ name: 'DELETE budget item', route: 'budgetItem', method: 'DELETE', level: 'edit', params: (t) => ({ ...trip(t), itemId: t.expenseId }) }),
  C({ name: 'GET expenses', route: 'expenses', method: 'GET', level: 'view', params: trip }),
  C({ name: 'POST expenses', route: 'expenses', method: 'POST', level: 'edit', params: trip,
    body: (t) => ({ label: 'x', category: 'FOOD', amount: 10, paidByEmail: t.session.email, participantEmails: [t.session.email] }) }),
  C({ name: 'PATCH split', route: 'split', method: 'PATCH', level: 'edit', params: (t) => ({ ...trip(t), splitId: t.splitId }), body: () => ({ isSettled: true }) }),
  C({ name: 'GET bookings', route: 'bookings', method: 'GET', level: 'view', params: trip }),
  C({ name: 'POST bookings', route: 'bookings', method: 'POST', level: 'edit', params: trip, body: () => ({ type: 'HOTEL', title: 'x', startDateTime: '2027-06-01T10:00' }) }),
  C({ name: 'PATCH booking', route: 'booking', method: 'PATCH', level: 'edit', params: (t) => ({ ...trip(t), bookingId: t.bookingId }), body: () => ({ title: 'Edited' }) }),
  C({ name: 'DELETE booking', route: 'booking', method: 'DELETE', level: 'edit', params: (t) => ({ ...trip(t), bookingId: t.bookingId }) }),
  C({ name: 'GET packing', route: 'packing', method: 'GET', level: 'view', params: trip }),
  C({ name: 'POST packing', route: 'packing', method: 'POST', level: 'edit', params: trip, body: () => ({ name: 'x' }) }),
  C({ name: 'PATCH packing item', route: 'packingItem', method: 'PATCH', level: 'edit', params: (t) => ({ ...trip(t), itemId: t.packingId }), body: () => ({ isPacked: true }) }),
  C({ name: 'DELETE packing item', route: 'packingItem', method: 'DELETE', level: 'edit', params: (t) => ({ ...trip(t), itemId: t.packingId }) }),
  C({ name: 'GET journal', route: 'journal', method: 'GET', level: 'view', params: trip }),
  C({ name: 'POST journal', route: 'journal', method: 'POST', level: 'edit', params: trip, body: () => ({ dayNumber: 1, title: 'x', content: 'y' }) }),
  // The entry was written by the owner: editors may only delete their own → 404; viewers can't edit → 403
  C({ name: 'DELETE journal entry', route: 'journalEntry', method: 'DELETE', level: 'edit', params: (t) => ({ ...trip(t), entryId: t.journalId }), override: { editor: 404 } }),
  // Notes and documents are private to their author: any member may use their own,
  // nobody can touch the owner's (record not found for them).
  C({ name: 'GET notes', route: 'notes', method: 'GET', level: 'view', params: trip }),
  C({ name: 'POST notes', route: 'notes', method: 'POST', level: 'view', params: trip, body: () => ({ title: 'x', content: 'y' }) }),
  C({ name: "PATCH note (owner's)", route: 'note', method: 'PATCH', level: 'view', params: (t) => ({ ...trip(t), noteId: t.noteId }), body: () => ({ title: 'Edited' }), override: { editor: 404, viewer: 404 } }),
  C({ name: "DELETE note (owner's)", route: 'note', method: 'DELETE', level: 'view', params: (t) => ({ ...trip(t), noteId: t.noteId }), override: { editor: 404, viewer: 404 } }),
  C({ name: 'GET documents', route: 'documents', method: 'GET', level: 'view', params: trip }),
  C({ name: 'POST documents', route: 'documents', method: 'POST', level: 'view', params: trip, body: () => ({ title: 'x', fileUrl: 'https://example.com/x' }) }),
  C({ name: "DELETE document (owner's)", route: 'document', method: 'DELETE', level: 'view', params: (t) => ({ ...trip(t), documentId: t.documentId }), override: { editor: 404, viewer: 404 } }),
  C({ name: 'GET members', route: 'members', method: 'GET', level: 'view', params: trip }),
  C({ name: 'POST members (invite)', route: 'members', method: 'POST', level: 'owner', params: trip, body: () => ({ email: 'new@example.test', role: 'VIEWER' }) }),
  C({ name: 'PATCH member', route: 'member', method: 'PATCH', level: 'owner', params: (t) => ({ ...trip(t), memberId: t.memberId }), body: () => ({ role: 'VIEWER' }) }),
  C({ name: 'DELETE member', route: 'member', method: 'DELETE', level: 'owner', params: (t) => ({ ...trip(t), memberId: t.memberId }) }),
  C({ name: 'POST member invite link', route: 'memberInvite', method: 'POST', level: 'owner', params: (t) => ({ ...trip(t), memberId: t.memberId }) }),
  C({ name: 'POST share', route: 'share', method: 'POST', level: 'owner', params: trip }),
  C({ name: 'DELETE share', route: 'share', method: 'DELETE', level: 'owner', params: trip }),
  C({ name: 'GET photos?tripId', route: 'photos', method: 'GET', level: 'view', params: () => ({}), path: (t) => `/api/photos?tripId=${t.tripId}` }),
  C({ name: 'POST photo upload (tripId)', route: 'photoUpload', method: 'POST', level: 'edit', params: () => ({}), form: true }),
  // Photo was uploaded by the owner: editors can't delete other people's photos
  C({ name: "DELETE photo (owner's)", route: 'photo', method: 'DELETE', level: 'edit', params: (t) => ({ photoId: t.photoId }), override: { editor: 403 } }),
  C({ name: 'POST ai/assistant (tripId)', route: 'ai', method: 'POST', level: 'edit', params: () => ({}),
    body: (t) => ({ tripId: t.tripId, destinations: ['Lisbon'], durationDays: 1, budgetTier: 'MODERATE', travelStyle: 'CULTURAL', groupType: 'SOLO' }) }),
]

const PERSONAS: Persona[] = ['owner', 'editor', 'viewer', 'pending', 'removed', 'outsider']
const RANK: Record<Persona, number> = { owner: 3, editor: 2, viewer: 1, pending: 0, removed: 0, outsider: 0 }
const NEED: Record<Level, number> = { view: 1, edit: 2, owner: 3 }

function expected(c: Case, p: Persona): number | 'ok' {
  if (c.override?.[p] !== undefined) return c.override[p]!
  if (RANK[p] === 0) return 404
  return RANK[p] >= NEED[c.level] ? 'ok' : 403
}

const snapshot = (t: TripFixture) =>
  prisma.trip.findUnique({
    where: { id: t.tripId },
    select: {
      title: true,
      _count: { select: { bookings: true, documents: true, notes: true, packingItems: true, journalEntries: true, members: true, budgetItems: true, itineraryDays: true, tripShares: true, placePhotos: true } },
      itineraryDays: { select: { notes: true, _count: { select: { items: true } } }, orderBy: { dayNumber: 'asc' } },
      members: { select: { id: true, role: true, status: true, userId: true, inviteTokenHash: true }, orderBy: { createdAt: 'asc' } },
    },
  })

let t: TripFixture
let who: Record<Persona, TestSessionData>

beforeEach(async () => {
  await resetDatabase()
  delete process.env.GEMINI_API_KEY
  setAdminEnabled(true)
  t = await seedTrip('alice')
  who = await seedPersonas(t)
  await prisma.tripShare.create({ data: { tripId: t.tripId, shareToken: `tok-${t.tripId}` } })
  setSession(null)
})

async function run(c: Case) {
  const mod: Mod = await R[c.route]()
  if (c.form) {
    const file = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' })
    return callForm(mod.POST, { file, placeName: 'Spot', tripId: t.tripId })
  }
  return call(mod[c.method], { method: c.method, params: c.params(t), body: c.body?.(t), path: c.path?.(t) })
}

describe.each(CASES)('$name', (c) => {
  it('rejects unauthenticated requests with 401 and changes nothing', async () => {
    const before = await snapshot(t)
    expect((await run(c)).status).toBe(401)
    expect(await snapshot(t)).toEqual(before)
  })

  it.each(PERSONAS)('as %s', async (persona) => {
    setSession(who[persona])
    const want = expected(c, persona)
    const before = await snapshot(t)
    const res = await run(c)
    if (want === 'ok') {
      expect(res.status, JSON.stringify(res.json)).toBeLessThan(300)
    } else {
      expect(res.status, JSON.stringify(res.json)).toBe(want)
      expect(res.json.data).toBeNull()
      if (!c.override?.[persona]) expect(await snapshot(t)).toEqual(before)
    }
  })
})

describe('what each role actually gets back', () => {
  it('viewers never receive booking confirmation codes; editors and owners do', async () => {
    const { GET } = await R.bookings()
    for (const [p, sees] of [['viewer', false], ['editor', true], ['owner', true]] as const) {
      setSession(who[p])
      const res = await call(GET, { method: 'GET', params: { tripId: t.tripId } })
      expect(res.status).toBe(200)
      expect(res.json.data.bookings).toHaveLength(1)
      expect(res.json.data.bookings[0].confirmationNumber).toBe(sees ? 'CONF-alice' : null)
      expect(JSON.stringify(res.json)).toContain('Booking alice')
      if (!sees) expect(JSON.stringify(res.json)).not.toContain('CONF-alice')
    }
  })

  it('a passport and its expiry date reach only the member who added it', async () => {
    const { POST, GET } = await R.documents()
    setSession(who.viewer)
    const params = { tripId: t.tripId }
    const body = { category: 'PASSPORT', title: 'Viewer passport', fileUrl: 'https://example.com/p', expiryDate: '2027-06-02' }
    expect((await call(POST, { method: 'POST', params, body })).status).toBe(201)
    for (const [p, sees] of [['viewer', true], ['editor', false], ['owner', false]] as const) {
      setSession(who[p])
      const text = JSON.stringify((await call(GET, { method: 'GET', params })).json)
      expect(text.includes('Viewer passport'), p).toBe(sees)
      expect(text.includes('2027-06-02'), p).toBe(sees)
    }
  })

  it('GET trip returns the caller\'s role', async () => {
    const { GET } = await R.trip()
    for (const p of ['owner', 'editor', 'viewer'] as const) {
      setSession(who[p])
      const res = await call(GET, { method: 'GET', params: { tripId: t.tripId } })
      expect(res.json.data.myRole).toBe(p.toUpperCase())
    }
  })

  it('trip list includes shared trips only for accepted members', async () => {
    const { GET } = await import('@/app/api/trips/route')
    const expectIds = { owner: [t.tripId], editor: [t.tripId], viewer: [t.tripId], pending: [], removed: [], outsider: [] }
    for (const p of PERSONAS) {
      setSession(who[p])
      const res = await call(GET, { method: 'GET', path: '/api/trips' })
      expect(res.json.data.trips.map((x: { id: string }) => x.id), p).toEqual(expectIds[p])
    }
  })

  it('members list shows roster status but never invite tokens or hashes', async () => {
    const { POST, GET } = await R.members()
    setSession(who.owner)
    await call(POST, { method: 'POST', params: { tripId: t.tripId }, body: { email: 'new@example.test' } })
    for (const p of ['owner', 'editor', 'viewer'] as const) {
      setSession(who[p])
      const res = await call(GET, { method: 'GET', params: { tripId: t.tripId } })
      const text = JSON.stringify(res.json)
      expect(text).not.toMatch(/inviteToken|token|hash/i)
      expect(res.json.data.members.find((m: any) => m.email === 'new@example.test').status).toBe('PENDING')
    }
  })
})

describe('Edit Trip Details form payload (PATCH /api/trips/[tripId])', () => {
  const payload = { title: 'Lisbon & Porto', description: null, coverImageUrl: null, currency: 'USD', totalBudget: 2500, status: 'PLANNED' }

  it.each(['owner', 'editor'] as const)('%s can save it', async (p) => {
    const { PATCH } = await R.trip()
    setSession(who[p])
    const res = await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body: payload })
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    expect(res.json.data).toMatchObject({ title: 'Lisbon & Porto', currency: 'USD', status: 'PLANNED', totalBudget: '2500', description: null, myRole: p.toUpperCase() })
    const row = await prisma.trip.findUniqueOrThrow({ where: { id: t.tripId } })
    expect(row.startDate.toISOString().slice(0, 10)).toBe('2027-06-01') // dates untouched
  })

  it('clearing optional fields works', async () => {
    const { PATCH } = await R.trip()
    setSession(who.owner)
    await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body: { ...payload, description: 'x', totalBudget: 10 } })
    const res = await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body: payload })
    expect(res.status).toBe(200)
    expect(await prisma.trip.findUniqueOrThrow({ where: { id: t.tripId } })).toMatchObject({ description: null })
  })

  it('refuses to change the currency once the trip has amounts, and changes nothing', async () => {
    const { PATCH } = await R.trip()
    setSession(who.owner)
    const res = await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body: { ...payload, currency: 'EUR' } })
    expect(res.status).toBe(409)
    expect(res.json.error).toMatch(/currency/i)
    const row = await prisma.trip.findUniqueOrThrow({ where: { id: t.tripId } })
    expect(row).toMatchObject({ currency: 'USD', title: 'Trip alice' })
    expect(String(row.totalBudget)).toBe('1000')
  })

  it('allows a currency change on a trip with no amounts at all', async () => {
    const { PATCH } = await R.trip()
    await prisma.budgetItem.deleteMany({ where: { tripId: t.tripId } })
    await prisma.itineraryItem.updateMany({ where: { day: { tripId: t.tripId } }, data: { estimatedCost: null } })
    await prisma.trip.update({ where: { id: t.tripId }, data: { totalBudget: null } })
    setSession(who.editor)
    const res = await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body: { currency: 'EUR' } })
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    expect(res.json.data.currency).toBe('EUR')
  })

  it.each(['viewer', 'pending', 'removed', 'outsider'] as const)('%s cannot', async (p) => {
    const { PATCH } = await R.trip()
    setSession(who[p])
    const res = await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body: payload })
    expect(res.status).toBe(p === 'viewer' ? 403 : 404)
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: t.tripId } })).title).toBe('Trip alice')
  })
})

describe('Changing trip dates (PATCH /api/trips/[tripId])', () => {
  const dayRows = () => prisma.itineraryDay.findMany({ where: { tripId: t.tripId }, orderBy: { dayNumber: 'asc' } })
  const patch = async (p: Persona, body: object) => {
    const { PATCH } = await R.trip()
    setSession(who[p])
    return call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body })
  }

  it('a longer trip adds empty days; existing days and activities stay', async () => {
    const res = await patch('editor', { endDate: '2027-06-04' })
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    const days = await dayRows()
    expect(days.map((d) => d.dayNumber)).toEqual([1, 2, 3, 4])
    expect(days.map((d) => d.date.toISOString().slice(0, 10))).toEqual(['2027-06-01', '2027-06-02', '2027-06-03', '2027-06-04'])
    expect(days[0].id).toBe(t.day1Id)
    expect(await prisma.itineraryItem.count({ where: { id: t.itemId } })).toBe(1)
  })

  it('moving the start shifts every day but keeps day numbers and activities', async () => {
    const res = await patch('owner', { startDate: '2027-07-10', endDate: '2027-07-11' })
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    const days = await dayRows()
    expect(days.map((d) => d.date.toISOString().slice(0, 10))).toEqual(['2027-07-10', '2027-07-11'])
    expect(days[0].id).toBe(t.day1Id)
    expect((await prisma.itineraryItem.findUniqueOrThrow({ where: { id: t.itemId } })).dayId).toBe(t.day1Id)
  })

  it('removing a day that has activities needs confirmation, then removes it with its budget rows, atomically', async () => {
    await prisma.itineraryDay.deleteMany({ where: { tripId: t.tripId, dayNumber: { gt: 2 } } })
    await patch('owner', { endDate: '2027-06-03' }) // 3 days
    const day3 = (await dayRows())[2]
    const extra = await prisma.itineraryItem.create({ data: { dayId: day3.id, title: 'Doomed', estimatedCost: 40 } })
    await prisma.budgetItem.create({ data: { tripId: t.tripId, itineraryItemId: extra.id, category: 'ACTIVITY', label: 'Doomed', amount: 40 } })

    const warn = await patch('editor', { endDate: '2027-06-02' })
    expect(warn.status).toBe(409)
    expect(warn.json.error).toMatch(/day 3/i)
    expect(warn.json.error).toMatch(/1 activity/)
    expect(warn.headers.get('X-Error-Code')).toBe('CONFIRM_REMOVE_DAYS')
    expect(await dayRows()).toHaveLength(3)
    expect(await prisma.itineraryItem.count({ where: { id: extra.id } })).toBe(1)
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: t.tripId } })).endDate.toISOString().slice(0, 10)).toBe('2027-06-03')

    const ok = await patch('editor', { endDate: '2027-06-02', confirmRemoveDays: true })
    expect(ok.status, JSON.stringify(ok.json)).toBe(200)
    expect(await dayRows()).toHaveLength(2)
    expect(await prisma.itineraryItem.count({ where: { id: extra.id } })).toBe(0)
    expect(await prisma.budgetItem.count({ where: { label: 'Doomed' } })).toBe(0)
    expect(await prisma.itineraryItem.count({ where: { id: t.itemId } })).toBe(1) // other days untouched
  })

  it('removing only empty days needs no confirmation', async () => {
    await patch('owner', { endDate: '2027-06-05' })
    const res = await patch('owner', { endDate: '2027-06-02' })
    expect(res.status).toBe(200)
    expect(await dayRows()).toHaveLength(2)
  })

  it.each([
    [{ startDate: '2027-06-05', endDate: '2027-06-01' }],
    [{ startDate: '2027-06-01', endDate: '2027-06-01' }],
    [{ endDate: '2027-06-01' }],
    [{ endDate: '2029-01-01' }],
    [{ startDate: '2027-02-31' }],
  ])('rejects an invalid range %j and changes nothing', async (body) => {
    const res = await patch('owner', body)
    expect(res.status).toBe(400)
    expect(await dayRows()).toHaveLength(2)
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: t.tripId } })).startDate.toISOString().slice(0, 10)).toBe('2027-06-01')
  })

  it.each(['viewer', 'pending', 'removed', 'outsider'] as const)('%s cannot change dates', async (p) => {
    const res = await patch(p, { endDate: '2027-06-09' })
    expect(res.status).toBe(p === 'viewer' ? 403 : 404)
    expect(await dayRows()).toHaveLength(2)
  })
})

describe('trip photos and members', () => {
  it('accepted members see the owner\'s trip photos (private bucket, signed server-side)', async () => {
    const { GET } = await R.photos()
    for (const p of ['editor', 'viewer'] as const) {
      setSession(who[p])
      const res = await call(GET, { method: 'GET', path: `/api/photos?tripId=${t.tripId}` })
      expect(res.status).toBe(200)
      expect(res.json.data).toHaveLength(1)
      expect(res.json.data[0].url).toContain(t.photoPath)
      expect(res.json.data[0].url).toContain('admin=1')
    }
  })

  it('without the service-role key, other people\'s photos are listed but not signed', async () => {
    setAdminEnabled(false)
    setSession(who.viewer)
    const { GET } = await R.photos()
    const res = await call(GET, { method: 'GET', path: `/api/photos?tripId=${t.tripId}` })
    expect(res.status).toBe(200)
    expect(res.json.data[0].url).toBeNull()
  })

  it('a removed member loses the photos of that trip, even their own, from /api/photos', async () => {
    const path = `${who.removed.id}/${t.tripId}/mine.jpg`
    fakeBucket.set(path, { contentType: 'image/jpeg', bytes: 3 })
    await prisma.placePhoto.create({ data: { userId: who.removed.id, tripId: t.tripId, placeName: 'mine', storagePath: path } })
    const { GET } = await R.photos()
    setSession(who.removed)
    const res = await call(GET, { method: 'GET', path: '/api/photos' })
    expect(res.json.data).toEqual([])
    // ...but the photo itself is kept for the trip
    expect(await prisma.placePhoto.count({ where: { tripId: t.tripId } })).toBe(2)
  })

  it('an editor can upload and delete their own photo; the owner can delete anyone\'s', async () => {
    const { POST } = await R.photoUpload()
    const { DELETE } = await R.photo()
    setSession(who.editor)
    const up = await callForm(POST, { file: new Blob([new Uint8Array([1])], { type: 'image/jpeg' }), tripId: t.tripId })
    expect(up.status, JSON.stringify(up.json)).toBe(201)
    const del = await call(DELETE, { method: 'DELETE', params: { photoId: up.json.data.id } })
    expect(del.status).toBe(200)

    const up2 = await callForm(POST, { file: new Blob([new Uint8Array([1])], { type: 'image/jpeg' }), tripId: t.tripId })
    setSession(who.owner)
    expect((await call(DELETE, { method: 'DELETE', params: { photoId: up2.json.data.id } })).status).toBe(200)
    expect(fakeBucket.has(up2.json.data.storagePath ?? '')).toBe(false)
    expect(await prisma.placePhoto.count({ where: { id: up2.json.data.id } })).toBe(0)
  })

  it('the owner cannot delete another member\'s photo when the service-role key is missing', async () => {
    const { POST } = await R.photoUpload()
    const { DELETE } = await R.photo()
    setSession(who.editor)
    const up = await callForm(POST, { file: new Blob([new Uint8Array([1])], { type: 'image/jpeg' }), tripId: t.tripId })
    setAdminEnabled(false)
    setSession(who.owner)
    const res = await call(DELETE, { method: 'DELETE', params: { photoId: up.json.data.id } })
    expect(res.status).toBe(503)
    expect(await prisma.placePhoto.count({ where: { id: up.json.data.id } })).toBe(1)
  })

  it('leaving ends access at once but keeps splits, journal entries, photos and the name', async () => {
    const { DELETE } = await R.member()
    const editorRow = await prisma.tripMember.findFirstOrThrow({ where: { tripId: t.tripId, userId: who.editor.id } })
    await prisma.journalEntry.create({ data: { tripId: t.tripId, userId: who.editor.id, dayNumber: 1, title: 'mine', content: 'x' } })
    await prisma.budgetItem.create({
      data: { tripId: t.tripId, category: 'FOOD', label: 'Lunch', amount: 20, paidByEmail: who.editor.email,
        splits: { create: [{ memberEmail: who.editor.email, amount: 10, isSettled: true }, { memberEmail: t.session.email, amount: 10 }] } },
    })
    const path = `${who.editor.id}/${t.tripId}/e.jpg`
    fakeBucket.set(path, { contentType: 'image/jpeg', bytes: 1 })
    await prisma.placePhoto.create({ data: { userId: who.editor.id, tripId: t.tripId, placeName: 'e', storagePath: path } })

    setSession(who.editor)
    expect((await call(DELETE, { method: 'DELETE', params: { tripId: t.tripId, memberId: 'me' } })).status).toBe(200)

    // Immediately locked out
    const { GET } = await R.trip()
    expect((await call(GET, { method: 'GET', params: { tripId: t.tripId } })).status).toBe(404)
    const { GET: itinerary } = await R.itinerary()
    expect((await call(itinerary, { method: 'GET', params: { tripId: t.tripId } })).status).toBe(404)

    // Data kept
    expect(await prisma.journalEntry.count({ where: { userId: who.editor.id } })).toBe(1)
    expect(await prisma.expenseSplit.count({ where: { memberEmail: who.editor.email } })).toBe(1)
    expect(await prisma.placePhoto.count({ where: { storagePath: path } })).toBe(1)
    expect(await prisma.tripMember.findUnique({ where: { id: editorRow.id } })).toMatchObject({ status: 'REMOVED', name: editorRow.name })

    // Owner still sees the name on the past expense
    setSession(who.owner)
    const { GET: expenses } = await R.expenses()
    const exp = await call(expenses, { method: 'GET', params: { tripId: t.tripId } })
    expect(exp.json.data.members.find((m: any) => m.email === who.editor.email)).toMatchObject({ status: 'REMOVED', name: editorRow.name })
  })

  it('the owner cannot "leave" their own trip, and outsiders cannot leave one they are not on', async () => {
    const { DELETE } = await R.member()
    setSession(who.owner)
    expect((await call(DELETE, { method: 'DELETE', params: { tripId: t.tripId, memberId: 'me' } })).status).toBe(400)
    setSession(who.outsider)
    expect((await call(DELETE, { method: 'DELETE', params: { tripId: t.tripId, memberId: 'me' } })).status).toBe(404)
  })

  it('removed members cannot be edited again, and cannot be removed twice', async () => {
    const removedRow = await prisma.tripMember.findFirstOrThrow({ where: { tripId: t.tripId, userId: who.removed.id } })
    setSession(who.owner)
    const { PATCH, DELETE } = await R.member()
    const p = { tripId: t.tripId, memberId: removedRow.id }
    expect((await call(PATCH, { method: 'PATCH', params: p, body: { role: 'VIEWER' } })).status).toBe(404)
    expect((await call(DELETE, { method: 'DELETE', params: p })).status).toBe(404)
  })

  it('AI assistant without a tripId still works for any logged-in user; unknown tripId is 404', async () => {
    const { POST } = await R.ai()
    const body = { destinations: ['Lisbon'], durationDays: 1, budgetTier: 'MODERATE', travelStyle: 'CULTURAL', groupType: 'SOLO' }
    setSession(who.outsider)
    expect((await call(POST, { method: 'POST', body })).status).toBe(200)
    expect((await call(POST, { method: 'POST', body: { ...body, tripId: '00000000-0000-4000-8000-000000000000' } })).status).toBe(404)
  })
})
