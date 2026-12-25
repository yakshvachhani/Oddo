// ============================================================
// GET /api/trips/[tripId]/print — what the printable itinerary may contain,
// for every role.
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase, seedTrip, seedPersonas, type TripFixture, type Persona, type TestSessionData } from './fixtures'

let t: TripFixture
let who: Record<Persona, TestSessionData>

const get = async (p: Persona | null, query = '') => {
  const { GET } = await import('@/app/api/trips/[tripId]/print/route')
  setSession(p ? who[p] : null)
  return call(GET, { method: 'GET', path: `/api/trips/${t.tripId}/print${query}`, params: { tripId: t.tripId } })
}

beforeEach(async () => {
  await resetDatabase()
  t = await seedTrip('alice')
  who = await seedPersonas(t)
  await prisma.booking.update({ where: { id: t.bookingId }, data: { notes: 'secret booking note', provider: 'Hotel Lux' } })
  setSession(null)
})

describe('printable itinerary', () => {
  it.each(['owner', 'editor'] as const)('%s gets days, activities, bookings with codes, and a budget summary', async (p) => {
    const res = await get(p)
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    const d = res.json.data
    expect(d.trip).toMatchObject({ title: 'Trip alice', startDate: '2027-06-01', endDate: '2027-06-02', myRole: p.toUpperCase() })
    expect(d.days.map((x: { dayNumber: number }) => x.dayNumber)).toEqual([1, 2])
    expect(d.days[0].items[0]).toMatchObject({ title: 'Item alice', estimatedCost: '25' })
    expect(d.bookings[0]).toMatchObject({ title: 'Booking alice', provider: 'Hotel Lux', confirmationNumber: 'CONF-alice' })
    // fixture: 25 (activity) + 60 (dinner) planned; total budget 1000
    expect(d.budget).toMatchObject({ totalBudget: '1000', totalEstimated: '85.00', remaining: '915.00', totalPaid: '0.00' })
    expect(d.budget.byCategory).toMatchObject({ ACTIVITY: '25.00', FOOD: '60.00' })
  })

  it('viewer gets the same itinerary but no booking confirmation codes', async () => {
    const res = await get('viewer')
    expect(res.status).toBe(200)
    expect(res.json.data.trip.myRole).toBe('VIEWER')
    expect(res.json.data.bookings[0]).toMatchObject({ title: 'Booking alice', confirmationNumber: null })
    expect(res.json.data.days[0].items).toHaveLength(1)
    expect(JSON.stringify(res.json)).not.toContain('CONF-alice')
  })

  it.each(['owner', 'editor', 'viewer'] as const)('%s never receives private notes, documents or who-owes-whom', async (p) => {
    const body = JSON.stringify((await get(p)).json)
    for (const secret of [
      'secret day note', 'secret item note', 'secret booking note', // free-text notes
      'Note alice', 'hello',                                         // travel note title + content
      'Doc alice', 'example.com/doc.pdf',                            // document title + url
      t.friendEmail, 'alice@example.test',                           // member / payer emails
      'paidByEmail', 'splits', 'memberEmail',
    ]) {
      expect(body, secret).not.toContain(secret)
    }
  })

  it.each(['pending', 'removed', 'outsider'] as const)('%s gets 404 and no data', async (p) => {
    const res = await get(p)
    expect(res.status).toBe(404)
    expect(res.json.data).toBeNull()
    expect(JSON.stringify(res.json)).not.toContain('Trip alice')
  })

  it('needs a login', async () => {
    expect((await get(null)).status).toBe(401)
  })

  it('an unknown trip is 404', async () => {
    const { GET } = await import('@/app/api/trips/[tripId]/print/route')
    setSession(who.owner)
    expect((await call(GET, { method: 'GET', params: { tripId: '00000000-0000-0000-0000-000000000000' } })).status).toBe(404)
  })
})

describe('offline copy payload (?offline=1)', () => {
  it.each(['owner', 'editor', 'viewer'] as const)('%s gets the itinerary but no booking codes', async (p) => {
    const res = await get(p, '?offline=1')
    expect(res.status).toBe(200)
    expect(res.json.data.bookings[0]).toMatchObject({ title: 'Booking alice', confirmationNumber: null })
    expect(res.json.data.days[0].items).toHaveLength(1)
    expect(JSON.stringify(res.json)).not.toContain('CONF-alice')
  })

  it('without the flag, owners and editors still get codes (the normal print page)', async () => {
    expect((await get('owner')).json.data.bookings[0].confirmationNumber).toBe('CONF-alice')
  })

  it.each(['pending', 'removed', 'outsider'] as const)('%s is told 404 (the client then deletes its saved copy)', async (p) => {
    expect((await get(p, '?offline=1')).status).toBe(404)
  })

  it('a member who is removed after saving gets 404 on the next refresh', async () => {
    expect((await get('editor', '?offline=1')).status).toBe(200)
    await prisma.tripMember.updateMany({ where: { userId: who.editor.id }, data: { status: 'REMOVED', removedAt: new Date() } })
    expect((await get('editor', '?offline=1')).status).toBe(404)
  })

  it('a signed-out request is 401 (the client then deletes everything)', async () => {
    expect((await get(null, '?offline=1')).status).toBe(401)
  })
})
