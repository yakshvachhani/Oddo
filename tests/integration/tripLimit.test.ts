// GET /api/trips?limit= is refused when it isn't a positive whole number, and capped at 50.

import { describe, it, expect, beforeAll } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase } from './fixtures'

beforeAll(async () => {
  await resetDatabase()
  const user = await prisma.user.create({ data: { email: 'alice@example.test' } })
  await prisma.trip.createMany({
    data: Array.from({ length: 52 }, (_, i) => ({
      userId: user.id, title: `Trip ${i}`, startDate: new Date('2027-06-01'), endDate: new Date('2027-06-02'),
    })),
  })
  setSession({ id: user.id, email: user.email })
})

const list = async (query: string) => {
  const { GET } = await import('@/app/api/trips/route')
  return call(GET, { method: 'GET', path: `/api/trips${query}` })
}

describe('GET /api/trips limit', () => {
  it.each(['abc', '0', '-5', '1.5', '10abc', '1e3', ''])('refuses "%s"', async (limit) => {
    const res = await list(`?limit=${limit}`)
    expect(res.status).toBe(400)
    expect(res.json.error).toBe('limit must be a whole number from 1 to 50.')
  })

  it.each([['', 20], ['?limit=1', 1], ['?limit=50', 50], ['?limit=100000', 50]])('"%s" returns %i', async (query, count) => {
    const res = await list(query)
    expect(res.status).toBe(200)
    expect(res.json.data.trips).toHaveLength(count)
  })

  it('also applies with a status filter', async () => {
    expect((await list('?status=DRAFT&limit=abc')).status).toBe(400)
    expect((await list('?status=DRAFT&limit=999')).json.data.trips).toHaveLength(50)
  })
})
