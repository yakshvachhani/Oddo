// ============================================================
// POST /api/trips/[tripId]/bookings/parse — every role, rate limit, and
// "the pasted text is never stored or logged".
// ============================================================

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase, seedTrip, seedPersonas, type TripFixture, type Persona, type TestSessionData } from './fixtures'
import { BOOKING_PARSE_LIMIT } from '@/lib/rateLimit'

let t: TripFixture
let who: Record<Persona, TestSessionData>

const EMAIL = `Your flight is booked
Airline: Air Example
Confirmation number: QX7K2P
Departure: 12 Jun 2027 09:45
passenger: Zelda Quillfeather`

const parse = async (p: Persona | null, body: unknown = { text: EMAIL }) => {
  const { POST } = await import('@/app/api/trips/[tripId]/bookings/parse/route')
  setSession(p ? who[p] : null)
  return call(POST, { method: 'POST', params: { tripId: t.tripId }, body })
}
const counts = async () => ({ bookings: await prisma.booking.count(), notes: await prisma.travelNote.count(), docs: await prisma.travelDocument.count() })

let spies: Array<ReturnType<typeof vi.spyOn>>
beforeEach(async () => {
  await resetDatabase()
  t = await seedTrip('alice')
  who = await seedPersonas(t)
  spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}))
  setSession(null)
})
afterEach(() => spies.forEach((s) => s.mockRestore()))

describe('paste-the-email parsing', () => {
  it.each(['owner', 'editor'] as const)('%s gets suggestions and nothing is saved', async (p) => {
    const before = await counts()
    const res = await parse(p)
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    expect(res.json.data.parsed).toMatchObject({
      type: 'FLIGHT', provider: 'Air Example', confirmationNumber: 'QX7K2P', startDateTime: '2027-06-12T09:45',
    })
    expect(await counts()).toEqual(before)
  })

  it('viewer is refused (403), pending/removed/outsider get 404, signed-out 401', async () => {
    const before = await counts()
    expect((await parse('viewer')).status).toBe(403)
    for (const p of ['pending', 'removed', 'outsider'] as const) expect((await parse(p)).status).toBe(404)
    expect((await parse(null)).status).toBe(401)
    expect(await counts()).toEqual(before)
  })

  it('refused roles get no parsed data back, and do not use up the rate limit', async () => {
    const res = await parse('viewer')
    expect(JSON.stringify(res.json)).not.toContain('QX7K2P')
    expect(await prisma.rateLimit.count()).toBe(0)
  })

  it('the pasted text is not stored anywhere in the database', async () => {
    await parse('editor')
    const dump = await prisma.$queryRaw<Array<{ hit: boolean }>>`
      SELECT EXISTS (
        SELECT 1 FROM bookings b WHERE b::text LIKE '%Zelda%'
        UNION ALL SELECT 1 FROM travel_notes n WHERE n::text LIKE '%Zelda%'
        UNION ALL SELECT 1 FROM rate_limits r WHERE r::text LIKE '%Zelda%'
        UNION ALL SELECT 1 FROM trips t WHERE t::text LIKE '%Zelda%'
      ) AS hit`
    expect(dump[0].hit).toBe(false)
  })

  it('the pasted text is not logged, on success or on bad input', async () => {
    await parse('editor')
    await parse('editor', { text: 'x'.repeat(30_000) + ' Zelda Quillfeather' })
    await parse('editor', { text: 123 })
    const logged = JSON.stringify(spies.flatMap((s) => s.mock.calls))
    expect(logged).not.toContain('Zelda')
    expect(logged).not.toContain('QX7K2P')
  })

  it.each([{}, { text: '' }, { text: '   ' }, { text: 5 }, { text: 'x'.repeat(20_001) }])('rejects bad input %#', async (body) => {
    const res = await parse('owner', body)
    expect(res.status).toBe(400)
  })

  it('is rate limited per user with Retry-After, and one user cannot use up another\'s allowance', async () => {
    for (let i = 0; i < BOOKING_PARSE_LIMIT.limit; i++) expect((await parse('owner')).status).toBe(200)
    const blocked = await parse('owner')
    expect(blocked.status).toBe(429)
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0)
    expect(blocked.json.error).toMatch(/confirmation imports/)
    expect((await parse('editor')).status).toBe(200)
  })
})
