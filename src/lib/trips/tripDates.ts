// ============================================================
// Changing a trip's dates keeps its itinerary days in step.
// Day N always sits on startDate + N - 1, so:
//   - moving the start shifts every day (activities stay on their day number)
//   - a longer trip gets new empty days at the end
//   - a shorter trip loses its last days, and the activities on them
// Runs inside the caller's transaction. Removing days that hold activities
// needs an explicit confirmation, otherwise nothing is changed.
// ============================================================

import type { Prisma } from '@prisma/client'
import { ApiError } from '@/lib/auth/helpers'
import { dayNumberToDate, tripDurationDays } from '@/lib/utils/date'
import { deleteItemsWithBudget } from '@/lib/trips/itinerary'

type Tx = Prisma.TransactionClient

export const CONFIRM_REMOVE_DAYS = 'CONFIRM_REMOVE_DAYS'
const MAX_TRIP_DAYS = 366

export function assertValidTripRange(startDate: string, endDate: string) {
  const days = tripDurationDays(startDate, endDate)
  if (!(days >= 2)) throw new ApiError(400, 'End date must be after start date')
  if (days > MAX_TRIP_DAYS) throw new ApiError(400, 'Trip duration cannot exceed 365 days')
}

export async function syncItineraryDays(
  tx: Tx,
  args: { tripId: string; startDate: string; endDate: string; confirmRemoveDays: boolean }
) {
  const { tripId, startDate, endDate, confirmRemoveDays } = args
  const wanted = tripDurationDays(startDate, endDate)
  const existing = await tx.itineraryDay.findMany({
    where: { tripId },
    orderBy: { dayNumber: 'asc' },
    include: { _count: { select: { items: true } } },
  })

  const doomed = existing.filter((d) => d.dayNumber > wanted)
  const activities = doomed.reduce((sum, d) => sum + d._count.items, 0)
  if (activities > 0 && !confirmRemoveDays) {
    const withItems = doomed.filter((d) => d._count.items > 0).map((d) => d.dayNumber)
    throw new ApiError(
      409,
      `Shortening the trip removes day${withItems.length > 1 ? 's' : ''} ${withItems.join(', ')} ` +
        `and ${activities} activit${activities === 1 ? 'y' : 'ies'} planned on ${withItems.length > 1 ? 'them' : 'it'}, with their budget entries.`,
      { 'X-Error-Code': CONFIRM_REMOVE_DAYS }
    )
  }

  if (doomed.length > 0) {
    await deleteItemsWithBudget(tx, { dayId: { in: doomed.map((d) => d.id) } })
    await tx.itineraryDay.deleteMany({ where: { id: { in: doomed.map((d) => d.id) } } })
  }

  const have = new Map(existing.filter((d) => d.dayNumber <= wanted).map((d) => [d.dayNumber, d]))
  const toCreate: Array<{ tripId: string; dayNumber: number; date: Date }> = []
  for (let n = 1; n <= wanted; n++) {
    const date = new Date(dayNumberToDate(startDate, n))
    const day = have.get(n)
    if (!day) toCreate.push({ tripId, dayNumber: n, date })
    else if (day.date.getTime() !== date.getTime()) {
      await tx.itineraryDay.update({ where: { id: day.id }, data: { date } })
    }
  }
  if (toCreate.length > 0) await tx.itineraryDay.createMany({ data: toCreate })

  return { removedDays: doomed.length, removedActivities: activities, addedDays: toCreate.length }
}
