// ============================================================
// Authorization matrix for every trip-scoped API route.
//   1. unauthenticated            → 401
//   2. wrong user (B's trip)      → 403/404, B's data unchanged
//   3. right user, nested record from another trip → 404, record unchanged
//   + control: right user, own record → 2xx (proves the 404s are scoping,
//     not a broken route)
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession, fakeBucket } from './session'
import { call, resetDatabase, seedTrip, type TripFixture } from './fixtures'

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyHandler = any
type Mod = Record<string, AnyHandler>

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
  expenses: () => import('@/app/api/trips/[tripId]/expenses/route'),
  split: () => import('@/app/api/trips/[tripId]/expenses/splits/[splitId]/route'),
  share: () => import('@/app/api/trips/[tripId]/share/route'),
  photos: () => import('@/app/api/photos/route'),
  photo: () => import('@/app/api/photos/[photoId]/route'),
} satisfies Record<string, () => Promise<Mod>>

type Ctx = { a: TripFixture; b: TripFixture }

/** A trip-scoped route call. `params(owner, nestedFrom)` builds route params. */
type Case = {
  name: string
  route: keyof typeof R
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  params: (owner: TripFixture, nested: TripFixture) => Record<string, string>
  body?: (owner: TripFixture) => unknown
  path?: (owner: TripFixture) => string
  /** Snapshot of the targeted record(s) in `t`, compared before/after attacks */
  probe: (t: TripFixture) => Promise<unknown>
  /** Has a nested id that must belong to the trip in the URL */
  nested?: boolean
}

const today = '2027-06-01T10:00'

const tripSnapshot = (t: TripFixture) =>
  prisma.trip.findUnique({
    where: { id: t.tripId },
    select: {
      title: true,
      _count: {
        select: {
          bookings: true, documents: true, notes: true, packingItems: true, journalEntries: true,
          members: true, budgetItems: true, itineraryDays: true, tripShares: true,
        },
      },
      itineraryDays: { select: { notes: true, _count: { select: { items: true } } }, orderBy: { dayNumber: 'asc' } },
    },
  })

const CASES: Case[] = [
  // ── Collection routes ──
  { name: 'GET trip', route: 'trip', method: 'GET', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  { name: 'PATCH trip', route: 'trip', method: 'PATCH', params: (o) => ({ tripId: o.tripId }), body: () => ({ title: 'Hacked' }), probe: tripSnapshot },
  { name: 'GET itinerary', route: 'itinerary', method: 'GET', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  {
    name: 'POST apply-plan', route: 'applyPlan', method: 'POST', params: (o) => ({ tripId: o.tripId }),
    body: () => ({ mode: 'REPLACE', days: [{ dayNumber: 1, items: [{ title: 'Injected', category: 'OTHER' }] }] }),
    probe: tripSnapshot,
  },
  { name: 'GET budget', route: 'budget', method: 'GET', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  { name: 'POST budget', route: 'budget', method: 'POST', params: (o) => ({ tripId: o.tripId }), body: () => ({ category: 'FOOD', label: 'x', amount: 5 }), probe: tripSnapshot },
  { name: 'GET bookings', route: 'bookings', method: 'GET', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  { name: 'POST bookings', route: 'bookings', method: 'POST', params: (o) => ({ tripId: o.tripId }), body: () => ({ type: 'HOTEL', title: 'x', startDateTime: today }), probe: tripSnapshot },
  { name: 'GET documents', route: 'documents', method: 'GET', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  { name: 'POST documents', route: 'documents', method: 'POST', params: (o) => ({ tripId: o.tripId }), body: () => ({ title: 'x', fileUrl: 'https://example.com/x' }), probe: tripSnapshot },
  { name: 'GET notes', route: 'notes', method: 'GET', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  { name: 'POST notes', route: 'notes', method: 'POST', params: (o) => ({ tripId: o.tripId }), body: () => ({ title: 'x', content: 'y' }), probe: tripSnapshot },
  { name: 'GET packing', route: 'packing', method: 'GET', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  { name: 'POST packing', route: 'packing', method: 'POST', params: (o) => ({ tripId: o.tripId }), body: () => ({ name: 'x' }), probe: tripSnapshot },
  { name: 'GET journal', route: 'journal', method: 'GET', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  { name: 'POST journal', route: 'journal', method: 'POST', params: (o) => ({ tripId: o.tripId }), body: () => ({ dayNumber: 1, title: 'x', content: 'y' }), probe: tripSnapshot },
  { name: 'GET members', route: 'members', method: 'GET', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  { name: 'POST members', route: 'members', method: 'POST', params: (o) => ({ tripId: o.tripId }), body: () => ({ email: 'new@example.test' }), probe: tripSnapshot },
  { name: 'GET expenses', route: 'expenses', method: 'GET', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  {
    name: 'POST expenses', route: 'expenses', method: 'POST', params: (o) => ({ tripId: o.tripId }),
    body: (o) => ({ label: 'x', category: 'FOOD', amount: 10, paidByEmail: o.session.email, participantEmails: [o.session.email] }),
    probe: tripSnapshot,
  },
  { name: 'POST share', route: 'share', method: 'POST', params: (o) => ({ tripId: o.tripId }), probe: tripSnapshot },
  { name: 'GET photos?tripId', route: 'photos', method: 'GET', params: () => ({}), path: (o) => `/api/photos?tripId=${o.tripId}`, probe: tripSnapshot },

  // ── Nested routes: the nested id must belong to the trip in the URL ──
  { name: 'PATCH day', route: 'day', method: 'PATCH', nested: true, params: (o, n) => ({ tripId: o.tripId, dayId: n.day1Id }), body: () => ({ notes: 'Hacked' }), probe: (t) => prisma.itineraryDay.findUnique({ where: { id: t.day1Id } }) },
  { name: 'DELETE day', route: 'day', method: 'DELETE', nested: true, params: (o, n) => ({ tripId: o.tripId, dayId: n.day2Id }), probe: (t) => prisma.itineraryDay.findUnique({ where: { id: t.day2Id } }) },
  { name: 'GET day items', route: 'dayItems', method: 'GET', nested: true, params: (o, n) => ({ tripId: o.tripId, dayId: n.day1Id }), probe: (t) => prisma.itineraryItem.count({ where: { dayId: t.day1Id } }) },
  { name: 'POST day item', route: 'dayItems', method: 'POST', nested: true, params: (o, n) => ({ tripId: o.tripId, dayId: n.day1Id }), body: () => ({ title: 'Injected', category: 'OTHER' }), probe: (t) => prisma.itineraryItem.count({ where: { dayId: t.day1Id } }) },
  {
    name: 'PATCH item (foreign day + item)', route: 'item', method: 'PATCH', nested: true,
    params: (o, n) => ({ tripId: o.tripId, dayId: n.day1Id, itemId: n.itemId }), body: () => ({ title: 'Hacked', estimatedCost: 999 }),
    probe: (t) => prisma.itineraryItem.findUnique({ where: { id: t.itemId }, include: { budgetItem: true } }),
  },
  {
    name: 'DELETE item (foreign day + item)', route: 'item', method: 'DELETE', nested: true,
    params: (o, n) => ({ tripId: o.tripId, dayId: n.day1Id, itemId: n.itemId }),
    probe: (t) => prisma.itineraryItem.findUnique({ where: { id: t.itemId }, include: { budgetItem: true } }),
  },
  {
    name: 'PATCH item (own day, foreign item)', route: 'item', method: 'PATCH', nested: true,
    params: (o, n) => ({ tripId: o.tripId, dayId: o.day1Id, itemId: n.itemId }), body: () => ({ title: 'Hacked' }),
    probe: (t) => prisma.itineraryItem.findUnique({ where: { id: t.itemId } }),
  },
  { name: 'PATCH budget item', route: 'budgetItem', method: 'PATCH', nested: true, params: (o, n) => ({ tripId: o.tripId, itemId: n.expenseId }), body: () => ({ label: 'Hacked' }), probe: (t) => prisma.budgetItem.findUnique({ where: { id: t.expenseId } }) },
  { name: 'DELETE budget item', route: 'budgetItem', method: 'DELETE', nested: true, params: (o, n) => ({ tripId: o.tripId, itemId: n.expenseId }), probe: (t) => prisma.budgetItem.findUnique({ where: { id: t.expenseId } }) },
  { name: 'PATCH booking', route: 'booking', method: 'PATCH', nested: true, params: (o, n) => ({ tripId: o.tripId, bookingId: n.bookingId }), body: () => ({ title: 'Hacked' }), probe: (t) => prisma.booking.findUnique({ where: { id: t.bookingId } }) },
  { name: 'DELETE booking', route: 'booking', method: 'DELETE', nested: true, params: (o, n) => ({ tripId: o.tripId, bookingId: n.bookingId }), probe: (t) => prisma.booking.findUnique({ where: { id: t.bookingId } }) },
  { name: 'DELETE document', route: 'document', method: 'DELETE', nested: true, params: (o, n) => ({ tripId: o.tripId, documentId: n.documentId }), probe: (t) => prisma.travelDocument.findUnique({ where: { id: t.documentId } }) },
  { name: 'PATCH note', route: 'note', method: 'PATCH', nested: true, params: (o, n) => ({ tripId: o.tripId, noteId: n.noteId }), body: () => ({ title: 'Hacked' }), probe: (t) => prisma.travelNote.findUnique({ where: { id: t.noteId } }) },
  { name: 'DELETE note', route: 'note', method: 'DELETE', nested: true, params: (o, n) => ({ tripId: o.tripId, noteId: n.noteId }), probe: (t) => prisma.travelNote.findUnique({ where: { id: t.noteId } }) },
  { name: 'PATCH packing item', route: 'packingItem', method: 'PATCH', nested: true, params: (o, n) => ({ tripId: o.tripId, itemId: n.packingId }), body: () => ({ isPacked: true }), probe: (t) => prisma.packingItem.findUnique({ where: { id: t.packingId } }) },
  { name: 'DELETE packing item', route: 'packingItem', method: 'DELETE', nested: true, params: (o, n) => ({ tripId: o.tripId, itemId: n.packingId }), probe: (t) => prisma.packingItem.findUnique({ where: { id: t.packingId } }) },
  { name: 'DELETE journal entry', route: 'journalEntry', method: 'DELETE', nested: true, params: (o, n) => ({ tripId: o.tripId, entryId: n.journalId }), probe: (t) => prisma.journalEntry.findUnique({ where: { id: t.journalId } }) },
  { name: 'PATCH member', route: 'member', method: 'PATCH', nested: true, params: (o, n) => ({ tripId: o.tripId, memberId: n.memberId }), body: () => ({ role: 'VIEWER' }), probe: (t) => prisma.tripMember.findUnique({ where: { id: t.memberId } }) },
  {
    // Not under /trips: the photo id itself must belong to the caller
    name: 'DELETE photo', route: 'photo', method: 'DELETE', nested: true,
    params: (_o, n) => ({ photoId: n.photoId }),
    probe: async (t) => ({
      row: await prisma.placePhoto.findUnique({ where: { id: t.photoId } }),
      file: fakeBucket.has(t.photoPath),
    }),
  },
  { name: 'PATCH split', route: 'split', method: 'PATCH', nested: true, params: (o, n) => ({ tripId: o.tripId, splitId: n.splitId }), body: () => ({ isSettled: true }), probe: (t) => prisma.expenseSplit.findUnique({ where: { id: t.splitId } }) },
]

// Not part of the matrix: DELETE member succeeds only when unused, DELETE trip/share
// are covered by the trip snapshot; both are exercised in behaviour.test.ts.

let ctx: Ctx

beforeEach(async () => {
  await resetDatabase()
  ctx = { a: await seedTrip('alice'), b: await seedTrip('bob') }
  setSession(null)
})

async function run(c: Case, owner: TripFixture, nested: TripFixture) {
  const mod: Mod = await R[c.route]()
  return call(mod[c.method], {
    method: c.method,
    params: c.params(owner, nested),
    body: c.body?.(owner),
    path: c.path?.(owner),
  })
}

describe.each(CASES)('$name', (c) => {
  it('rejects unauthenticated requests with 401', async () => {
    const before = await c.probe(ctx.a)
    const res = await run(c, ctx.a, ctx.a)
    expect(res.status).toBe(401)
    expect(res.json).toMatchObject({ data: null, error: expect.any(String) })
    expect(await c.probe(ctx.a)).toEqual(before)
  })

  it("rejects another user's trip without changing it", async () => {
    setSession(ctx.a.session)
    const before = await c.probe(ctx.b)
    const res = await run(c, ctx.b, ctx.b)
    expect([403, 404]).toContain(res.status)
    expect(res.json.data).toBeNull()
    expect(await c.probe(ctx.b)).toEqual(before)
  })

  if (c.nested) {
    it('rejects a nested record from another trip with 404 and leaves it unchanged', async () => {
      setSession(ctx.a.session)
      const before = await c.probe(ctx.b)
      const res = await run(c, ctx.a, ctx.b)
      expect(res.status).toBe(404)
      expect(await c.probe(ctx.b)).toEqual(before)
    })
  }

  it('control: succeeds for the owner on their own data', async () => {
    setSession(ctx.a.session)
    const res = await run(c, ctx.a, ctx.a)
    expect(res.status, JSON.stringify(res.json)).toBeLessThan(300)
  })
})
