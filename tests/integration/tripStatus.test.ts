// Every place that reports a trip's status uses the same rule.

import { describe, it, expect, beforeAll } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase } from './fixtures'
import { load } from './load'

type Handler = Parameters<typeof call>[0]
const route = async (path: string) => (await load<Record<string, Handler>>(`src/app/api/${path}/route.ts`))

const ids: Record<string, string> = {}
let userId: string

beforeAll(async () => {
  await resetDatabase()
  const user = await prisma.user.create({ data: { email: 'alice@example.test', fullName: 'Alice', isAdmin: true } })
  userId = user.id
  setSession({ id: user.id, email: user.email })
  const make = async (title: string, status: string, start: string, end: string, createdAt: string) => {
    ids[title] = (await prisma.trip.create({
      data: { userId, title, status, startDate: new Date(start), endDate: new Date(end), createdAt: new Date(createdAt) },
    })).id
  }
  await make('past', 'PLANNED', '2000-01-01', '2000-01-05', '2020-01-06')
  await make('current', 'PLANNED', '2000-01-01', '2999-01-01', '2020-01-05')
  await make('future', 'ONGOING', '2998-01-01', '2998-01-05', '2020-01-04')
  await make('cancelled', 'CANCELLED', '2000-01-01', '2000-01-05', '2020-01-03')
  await make('draft', 'DRAFT', '2000-01-01', '2000-01-05', '2020-01-02')
  await make('done-early', 'COMPLETED', '2998-01-01', '2998-01-05', '2020-01-01')
})

const EXPECTED = { past: 'COMPLETED', current: 'ONGOING', future: 'PLANNED', cancelled: 'CANCELLED', draft: 'DRAFT', 'done-early': 'COMPLETED' }
const byTitle = (rows: Array<{ title: string; status: string }>) => Object.fromEntries(rows.map((r) => [r.title, r.status]))
const list = async (query = '') => {
  const { GET } = await route('trips')
  return (await call(GET, { method: 'GET', path: `/api/trips${query}` })).json.data
}
const admin = async (query = '') => {
  const { GET } = await route('admin/trips')
  return (await call(GET, { method: 'GET', path: `/api/admin/trips${query}` })).json.data
}

describe('trip status', () => {
  it('is the same in the trip list, the trip itself and Admin', async () => {
    expect(byTitle((await list()).trips)).toEqual(EXPECTED)
    expect(byTitle((await admin()).items)).toEqual(EXPECTED)
    const { GET } = await route('trips/[tripId]')
    for (const [title, status] of Object.entries(EXPECTED))
      expect((await call(GET, { method: 'GET', params: { tripId: ids[title] } })).json.data.status, title).toBe(status)
  })

  it.each(['DRAFT', 'PLANNED', 'ONGOING', 'COMPLETED', 'CANCELLED'])('filters by the shown status: %s', async (status) => {
    const titles = Object.entries(EXPECTED).filter(([, s]) => s === status).map(([t]) => t).sort()
    for (const data of [await list(`?status=${status}`), await admin(`?status=${status}`)]) {
      expect((data.trips ?? data.items).map((r: { title: string }) => r.title).sort()).toEqual(titles)
      expect(data.total).toBe(titles.length)
    }
  })

  it('pages through a filtered list', async () => {
    const first = await list('?status=COMPLETED&limit=1')
    expect(first.trips.map((t: { title: string }) => t.title)).toEqual(['past'])
    const second = await list(`?status=COMPLETED&limit=1&cursor=${first.nextCursor}`)
    expect(second.trips.map((t: { title: string }) => t.title)).toEqual(['done-early'])
    expect(second.nextCursor).toBeNull()
  })

  it("uses the destination's time zone and doesn't change what is stored", async () => {
    // A trip that is over in UTC-12 terms is judged by its own city
    const city = await prisma.city.create({ data: { name: 'Kiritimati', country: 'Kiribati', countryCode: 'KI', timezone: 'Pacific/Kiritimati' } })
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Kiritimati' }).format(new Date())
    const trip = await prisma.trip.create({
      data: {
        userId, title: 'zoned', status: 'PLANNED', startDate: new Date(today), endDate: new Date(today),
        itineraryDays: { create: { dayNumber: 1, date: new Date(today), cityId: city.id } },
      },
    })
    expect(byTitle((await list('?status=ONGOING')).trips).zoned).toBe('ONGOING')
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).status).toBe('PLANNED')
  })
})
