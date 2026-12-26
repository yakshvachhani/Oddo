// The public share page prints what it is given, so what it is given must hold nothing private.

import { describe, it, expect, beforeAll } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase, seedTrip } from './fixtures'

const token = 'a'.repeat(16)
let body = ''

beforeAll(async () => {
  await resetDatabase()
  const t = await seedTrip('alice')
  await prisma.tripShare.create({ data: { tripId: t.tripId, shareToken: token } })
  setSession(null)
  const { GET } = await import('@/app/api/share/[shareToken]/route')
  const res = await call(GET, { method: 'GET', params: { shareToken: token } })
  expect(res.status).toBe(200)
  body = JSON.stringify(res.json)
})

describe('GET /api/share/[shareToken]', () => {
  it('has the itinerary', () => expect(body).toContain('Item alice'))

  it.each(['CONF-alice', 'Booking alice', 'secret day note', 'secret item note', 'Note alice', 'Doc alice', 'Dinner alice', 'Journal alice', 'Socks alice', 'alice@example.test'])(
    'never contains %s',
    (secret) => expect(body).not.toContain(secret)
  )
})
