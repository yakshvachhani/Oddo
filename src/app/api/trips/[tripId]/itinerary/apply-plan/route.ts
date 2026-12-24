// ============================================================
// POST /api/trips/[tripId]/itinerary/apply-plan
// Atomically appends or replaces items on several days (AI planner).
// Everything runs in one transaction: if any write fails, no day is
// cleared and no item is added.
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { applyPlanSchema } from '@/lib/validation/itinerary.schema'
import { createItemWithBudget, deleteItemsWithBudget } from '@/lib/trips/itinerary'

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'edit')
    const { mode, days } = await parseBody(request, applyPlanSchema)

    const trip = await prisma.trip.findUnique({
      where: { id: params.tripId },
      select: {
        currency: true,
        itineraryDays: {
          where: { dayNumber: { in: days.map((d) => d.dayNumber) } },
          select: { id: true, dayNumber: true, items: { select: { sortOrder: true } } },
        },
      },
    })
    if (!trip) throw new ApiError(404, 'Trip not found.')

    const dayByNumber = new Map(trip.itineraryDays.map((d) => [d.dayNumber, d]))
    const missing = days.filter((d) => !dayByNumber.has(d.dayNumber)).map((d) => d.dayNumber)
    if (missing.length > 0) {
      throw new ApiError(400, `This trip has no Day ${missing.join(', ')}.`)
    }

    const result = await prisma.$transaction(
      async (tx) => {
        let removed = 0
        let added = 0
        for (const planDay of days) {
          const day = dayByNumber.get(planDay.dayNumber)!
          if (mode === 'REPLACE') {
            removed += await deleteItemsWithBudget(tx, { dayId: day.id })
          }
          let sortOrder =
            mode === 'REPLACE' ? 0 : day.items.reduce((max, i) => Math.max(max, i.sortOrder + 1), 0)
          for (const item of planDay.items) {
            await createItemWithBudget(tx, {
              tripId: params.tripId,
              dayId: day.id,
              tripCurrency: trip.currency,
              data: { ...item, sortOrder: sortOrder++ },
            })
            added++
          }
        }
        return { added, removed, days: days.length }
      },
      { timeout: 30_000 }
    )

    return apiSuccess(result)
  }
)
