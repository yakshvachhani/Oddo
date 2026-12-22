import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// ── Mocks for Prisma and Supabase Auth ───────────────────────
const mockState = vi.hoisted(() => ({
  userId: 'user-owner-1',
  trips: new Map<string, any>(),
  days: new Map<string, any>(),
  items: new Map<string, any>(),
  budgetItems: new Map<string, any>(),
  shares: new Map<string, any>(),
  seq: 1,
}))

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: { id: mockState.userId } },
        error: null,
      })),
    },
  })),
  createSupabaseAdminClient: vi.fn(),
}))

const nextId = (prefix: string) => `${prefix}-${mockState.seq++}`

vi.mock('@/lib/prisma', () => {
  const tx = {
    trip: {
      create: vi.fn(async ({ data }: any) => {
        const trip = {
          id: '00000000-0000-4000-8000-000000000001',
          userId: data.userId,
          title: data.title,
          description: data.description ?? null,
          coverImageUrl: null,
          status: data.status ?? 'DRAFT',
          startDate: data.startDate,
          endDate: data.endDate,
          totalBudget: data.totalBudget !== null ? { toString: () => String(data.totalBudget) } : null,
          currency: data.currency ?? 'USD',
          createdAt: new Date('2026-12-01T00:00:00Z'),
          updatedAt: new Date('2026-12-01T00:00:00Z'),
        }
        mockState.trips.set(trip.id, trip)
        return trip
      }),
    },
    itineraryDay: {
      createMany: vi.fn(async ({ data }: any) => {
        for (const d of data) {
          const id = `00000000-0000-4000-8000-00000000010${d.dayNumber}`
          mockState.days.set(id, {
            id,
            tripId: d.tripId,
            cityId: null,
            city: null,
            dayNumber: d.dayNumber,
            date: d.date,
            notes: null,
          })
        }
        return { count: data.length }
      }),
    },
    itineraryItem: {
      create: vi.fn(async ({ data }: any) => {
        const id = nextId('item')
        const item = {
          id,
          dayId: data.dayId,
          activityId: data.activityId ?? null,
          activity: null,
          title: data.title,
          description: data.description ?? null,
          category: data.category ?? 'OTHER',
          startTime: data.startTime ?? null,
          endTime: data.endTime ?? null,
          durationMinutes: data.durationMinutes ?? null,
          estimatedCost:
            data.estimatedCost !== null && data.estimatedCost !== undefined
              ? { toString: () => String(data.estimatedCost) }
              : null,
          currency: data.currency ?? 'USD',
          sortOrder: data.sortOrder ?? 0,
          notes: data.notes ?? null,
        }
        mockState.items.set(id, item)
        return item
      }),
    },
    budgetItem: {
      create: vi.fn(async ({ data }: any) => {
        const id = nextId('budget')
        const b = {
          id,
          tripId: data.tripId,
          itineraryItemId: data.itineraryItemId ?? null,
          category: data.category,
          label: data.label,
          amount: { toString: () => Number(data.amount).toFixed(2) },
          currency: data.currency ?? 'USD',
          isPaid: data.isPaid ?? false,
          paidAt: null,
          createdAt: new Date('2026-12-01T00:00:00Z'),
        }
        mockState.budgetItems.set(id, b)
        return b
      }),
    },
  }

  return {
    prisma: {
      $transaction: vi.fn(async (cb: any) => cb(tx)),
      trip: {
        findUnique: vi.fn(async ({ where }: any) => {
          const trip = mockState.trips.get(where.id)
          if (!trip) return null
          return { ...trip, members: [] }
        }),
      },
      itineraryDay: {
        findMany: vi.fn(async ({ where }: any) =>
          Array.from(mockState.days.values())
            .filter((d) => d.tripId === where.tripId)
            .sort((a, b) => a.dayNumber - b.dayNumber)
            .map((d) => ({
              ...d,
              items: Array.from(mockState.items.values()).filter((it) => it.dayId === d.id),
            }))
        ),
        findFirst: vi.fn(async ({ where }: any) => {
          const d = mockState.days.get(where.id)
          return d && d.tripId === where.tripId ? d : null
        }),
      },
      budgetItem: {
        findMany: vi.fn(async ({ where }: any) =>
          Array.from(mockState.budgetItems.values()).filter((b) => b.tripId === where.tripId)
        ),
        create: tx.budgetItem.create,
      },
      tripShare: {
        updateMany: vi.fn(async ({ where, data }: any) => {
          for (const s of mockState.shares.values()) {
            if (s.tripId === where.tripId && s.isActive === where.isActive) {
              s.isActive = data.isActive
            }
          }
          return { count: 0 }
        }),
        create: vi.fn(async ({ data }: any) => {
          const share = {
            id: nextId('share'),
            tripId: data.tripId,
            shareToken: data.shareToken,
            isActive: data.isActive,
            createdAt: new Date('2026-12-01T00:00:00Z'),
            expiresAt: null,
          }
          mockState.shares.set(share.shareToken, share)
          return share
        }),
        findUnique: vi.fn(async ({ where }: any) => {
          const share = mockState.shares.get(where.shareToken)
          if (!share) return null
          const trip = mockState.trips.get(share.tripId)
          return {
            ...share,
            trip: {
              ...trip,
              user: { fullName: 'Owner Tester', avatarUrl: null },
              itineraryDays: Array.from(mockState.days.values())
                .filter((d) => d.tripId === trip.id)
                .sort((a, b) => a.dayNumber - b.dayNumber)
                .map((d) => ({
                  ...d,
                  items: Array.from(mockState.items.values()).filter((it) => it.dayId === d.id),
                })),
            },
          }
        }),
      },
    },
  }
})

import { POST as createTrip } from '@/app/api/trips/route'
import { GET as getItinerary } from '@/app/api/trips/[tripId]/itinerary/route'
import { POST as addItineraryItem } from '@/app/api/trips/[tripId]/itinerary/days/[dayId]/items/route'
import { GET as getBudget } from '@/app/api/trips/[tripId]/budget/route'
import { POST as createShare } from '@/app/api/trips/[tripId]/share/route'
import { GET as getPublicShare } from '@/app/api/share/[shareToken]/route'

describe('API smoke flow: trip -> itinerary -> budget -> share', () => {
  beforeEach(() => {
    mockState.trips.clear()
    mockState.days.clear()
    mockState.items.clear()
    mockState.budgetItems.clear()
    mockState.shares.clear()
    mockState.seq = 1
    mockState.userId = 'user-owner-1'
  })

  it('runs the full trip planning journey end-to-end', async () => {
    // 1. Create a 3-day trip
    const tripRes = await createTrip(
      new NextRequest('http://localhost:3000/api/trips', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Tokyo Smoke Trip',
          startDate: '2027-03-01',
          endDate: '2027-03-03',
          totalBudget: 500,
          currency: 'USD',
        }),
        headers: { 'Content-Type': 'application/json' },
      })
    )
    expect(tripRes.status).toBe(201)
    const { data: trip } = await tripRes.json()
    expect(trip.title).toBe('Tokyo Smoke Trip')

    // 2. Fetch auto-generated itinerary days
    const itinRes = await getItinerary(
      new NextRequest(`http://localhost:3000/api/trips/${trip.id}/itinerary`),
      { params: { tripId: trip.id } }
    )
    expect(itinRes.status).toBe(200)
    const { data: itin } = await itinRes.json()
    expect(itin.days).toHaveLength(3)

    // 3. Add a paid activity to Day 1 (auto-creates linked BudgetItem)
    const day1 = itin.days[0]
    const addItemRes = await addItineraryItem(
      new NextRequest(
        `http://localhost:3000/api/trips/${trip.id}/itinerary/days/${day1.id}/items`,
        {
          method: 'POST',
          body: JSON.stringify({
            title: 'Tsukiji Food Tour',
            category: 'FOOD',
            durationMinutes: 120,
            estimatedCost: 45,
            currency: 'USD',
            notes: 'Private booking ref #123',
          }),
          headers: { 'Content-Type': 'application/json' },
        }
      ),
      { params: { tripId: trip.id, dayId: day1.id } }
    )
    expect(addItemRes.status).toBe(201)

    // 4. Verify budget summary reflects auto-created expense
    const budgetRes = await getBudget(
      new NextRequest(`http://localhost:3000/api/trips/${trip.id}/budget`),
      { params: { tripId: trip.id } }
    )
    expect(budgetRes.status).toBe(200)
    const { data: budget } = await budgetRes.json()
    expect(budget.totalBudget).toBe('500')
    expect(budget.totalEstimated).toBe('45.00')
    expect(budget.remaining).toBe('455.00')
    expect(budget.items).toHaveLength(1)

    // 5. Generate share token and verify public view hides private budget & notes
    const shareRes = await createShare(
      new NextRequest(`http://localhost:3000/api/trips/${trip.id}/share`, {
        method: 'POST',
      }),
      { params: { tripId: trip.id } }
    )
    expect(shareRes.status).toBe(201)
    const { data: share } = await shareRes.json()
    expect(share.shareToken).toBeTruthy()

    const publicRes = await getPublicShare(
      new NextRequest(`http://localhost:3000/api/share/${share.shareToken}`),
      { params: { shareToken: share.shareToken } }
    )
    expect(publicRes.status).toBe(200)
    const { data: publicTrip } = await publicRes.json()
    expect(publicTrip.trip.totalBudget).toBeNull()
    expect(publicTrip.days[0].items[0].estimatedCost).toBeNull()
    expect(publicTrip.days[0].items[0].notes).toBeNull()
    expect(publicTrip.days[0].items[0].title).toBe('Tsukiji Food Tour')
  })
})
