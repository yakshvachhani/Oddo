// An expense added as already paid records when.

import { describe, it, expect, beforeAll } from 'vitest'
import { setSession } from './session'
import { call, resetDatabase, seedTrip, type TripFixture } from './fixtures'

let t: TripFixture
beforeAll(async () => {
  await resetDatabase()
  t = await seedTrip('alice')
  setSession(t.session)
})

const add = async (isPaid?: boolean) => {
  const { POST } = await import('@/app/api/trips/[tripId]/budget/route')
  return call(POST, { method: 'POST', params: { tripId: t.tripId }, body: { category: 'FOOD', label: 'Lunch', amount: 12, isPaid } })
}

describe('POST /api/trips/[tripId]/budget', () => {
  it('saves the payment date of a paid expense', async () => {
    const before = Date.now()
    const res = await add(true)
    expect(res.status).toBe(201)
    expect(Date.parse(res.json.data.paidAt)).toBeGreaterThanOrEqual(before - 1000)
  })

  it.each([false, undefined])('leaves it empty when isPaid is %s', async (isPaid) => {
    expect((await add(isPaid)).json.data).toMatchObject({ isPaid: false, paidAt: null })
  })
})
