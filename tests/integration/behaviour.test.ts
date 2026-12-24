// ============================================================
// Behavioural guarantees that the authorization matrix doesn't cover.
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'node:crypto'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase, seedTrip, type TripFixture } from './fixtures'

const applyPlan = () => import('@/app/api/trips/[tripId]/itinerary/apply-plan/route')
const itemRoute = () => import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/items/[itemId]/route')
const dayRoute = () => import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/route')
const copyRoute = () => import('@/app/api/share/[shareToken]/copy/route')
const documentsRoute = () => import('@/app/api/trips/[tripId]/documents/route')
const memberRoute = () => import('@/app/api/trips/[tripId]/members/[memberId]/route')

let a: TripFixture
let b: TripFixture

beforeEach(async () => {
  await resetDatabase()
  a = await seedTrip('alice')
  b = await seedTrip('bob')
  setSession(a.session)
})

const itemsOn = (dayId: string) =>
  prisma.itineraryItem.findMany({ where: { dayId }, select: { id: true, title: true }, orderBy: { sortOrder: 'asc' } })

describe('apply-plan (AI Planner Append/Replace)', () => {
  it('REPLACE is atomic: a failure on a later day leaves every day untouched', async () => {
    const { POST } = await applyPlan()
    const beforeDay1 = await itemsOn(a.day1Id)
    const beforeBudget = await prisma.budgetItem.count({ where: { tripId: a.tripId } })

    const res = await call(POST, {
      method: 'POST',
      params: { tripId: a.tripId },
      body: {
        mode: 'REPLACE',
        days: [
          { dayNumber: 1, items: [{ title: 'New morning', category: 'SIGHTSEEING', estimatedCost: 10 }] },
          // Valid UUID that references no Activity → FK violation inside the transaction
          { dayNumber: 2, items: [{ title: 'Broken', category: 'OTHER', activityId: randomUUID() }] },
        ],
      },
    })

    expect(res.status).toBe(500)
    expect(await itemsOn(a.day1Id)).toEqual(beforeDay1) // day 1 not emptied
    expect(await itemsOn(a.day2Id)).toEqual([])
    expect(await prisma.budgetItem.count({ where: { tripId: a.tripId } })).toBe(beforeBudget)
  })

  it('REPLACE swaps items and removes the replaced items’ budget rows', async () => {
    const { POST } = await applyPlan()
    const res = await call(POST, {
      method: 'POST',
      params: { tripId: a.tripId },
      body: {
        mode: 'REPLACE',
        days: [{ dayNumber: 1, items: [{ title: 'Museum', category: 'CULTURE', estimatedCost: 15 }] }],
      },
    })
    expect(res.status).toBe(200)
    expect(res.json.data).toEqual({ added: 1, removed: 1, days: 1 })
    expect((await itemsOn(a.day1Id)).map((i) => i.title)).toEqual(['Museum'])
    expect(await prisma.budgetItem.findUnique({ where: { id: a.itemBudgetId } })).toBeNull()
  })

  it('APPEND keeps existing items and continues the sort order', async () => {
    const { POST } = await applyPlan()
    const res = await call(POST, {
      method: 'POST',
      params: { tripId: a.tripId },
      body: { mode: 'APPEND', days: [{ dayNumber: 1, items: [{ title: 'Dinner', category: 'FOOD' }] }] },
    })
    expect(res.status).toBe(200)
    expect((await itemsOn(a.day1Id)).map((i) => i.title)).toEqual(['Item alice', 'Dinner'])
  })

  it('rejects plan days that the trip does not have', async () => {
    const { POST } = await applyPlan()
    const res = await call(POST, {
      method: 'POST',
      params: { tripId: a.tripId },
      body: { mode: 'APPEND', days: [{ dayNumber: 9, items: [{ title: 'x', category: 'OTHER' }] }] },
    })
    expect(res.status).toBe(400)
  })
})

describe('deleting itinerary records removes linked budget rows', () => {
  it('item DELETE', async () => {
    const { DELETE } = await itemRoute()
    const res = await call(DELETE, { method: 'DELETE', params: { tripId: a.tripId, dayId: a.day1Id, itemId: a.itemId } })
    expect(res.status).toBe(200)
    expect(await prisma.budgetItem.findUnique({ where: { id: a.itemBudgetId } })).toBeNull()
  })

  it('day DELETE', async () => {
    const { DELETE } = await dayRoute()
    const res = await call(DELETE, { method: 'DELETE', params: { tripId: a.tripId, dayId: a.day1Id } })
    expect(res.status).toBe(200)
    expect(await prisma.budgetItem.findUnique({ where: { id: a.itemBudgetId } })).toBeNull()
  })
})

describe('share copy', () => {
  async function shareBobsTrip(expiresAt: Date | null = null) {
    const token = 'AbCdEf0123456789' // isValidShareToken: 16 alphanumerics
    await prisma.tripShare.create({ data: { tripId: b.tripId, shareToken: token, expiresAt } })
    return token
  }

  it('copies only what the public view shows (no notes, costs or budget)', async () => {
    const token = await shareBobsTrip()
    const { POST } = await copyRoute()
    const res = await call(POST, { method: 'POST', params: { shareToken: token } })
    expect(res.status, JSON.stringify(res.json)).toBe(201)

    const copy = await prisma.trip.findFirst({
      where: { userId: a.userId, title: { contains: 'bob' } },
      include: { itineraryDays: { include: { items: true } } },
    })
    expect(copy).not.toBeNull()
    expect(copy!.totalBudget).toBeNull()
    const items = copy!.itineraryDays.flatMap((d) => d.items)
    expect(items.length).toBeGreaterThan(0)
    expect(copy!.itineraryDays.every((d) => d.notes === null)).toBe(true)
    expect(items.every((i) => i.notes === null && i.estimatedCost === null)).toBe(true)
  })

  it('rejects an expired share link', async () => {
    const token = await shareBobsTrip(new Date(Date.now() - 60_000))
    const { POST } = await copyRoute()
    const res = await call(POST, { method: 'POST', params: { shareToken: token } })
    expect(res.status).toBe(404)
  })
})

describe('input hardening', () => {
  it('rejects non-http(s) document links', async () => {
    const { POST } = await documentsRoute()
    const res = await call(POST, {
      method: 'POST',
      params: { tripId: a.tripId },
      body: { title: 'evil', fileUrl: 'javascript:alert(1)' },
    })
    expect(res.status).toBe(400)
  })

  it('refuses to remove a member who is part of a shared expense', async () => {
    const { DELETE } = await memberRoute()
    const res = await call(DELETE, { method: 'DELETE', params: { tripId: a.tripId, memberId: a.memberId } })
    expect(res.status).toBe(409)
  })
})

describe('AI assistant (live)', () => {
  // Opt-in: makes one real Gemini call when GEMINI_API_KEY is set in the shell.
  // The route only returns source LIVE_AI after the reply passes aiPlanSchema;
  // otherwise it falls back to SMART_ENGINE with a notice, which fails this test.
  it.skipIf(!process.env.GEMINI_API_KEY)(
    'returns a schema-valid LIVE_AI plan without falling back',
    async () => {
      const { POST } = await import('@/app/api/ai/assistant/route')
      const res = await call(POST, {
        method: 'POST',
        body: { destinations: ['Lisbon'], durationDays: 2, budgetTier: 'MODERATE', travelStyle: 'FOODIE', groupType: 'COUPLE' },
      })
      expect(res.status).toBe(200)
      expect(res.json.data.notice).toBeNull()
      expect(res.json.data.plan.source).toBe('LIVE_AI')
      expect(res.json.data.plan.days.length).toBeGreaterThan(0)
    },
    60_000
  )
})
