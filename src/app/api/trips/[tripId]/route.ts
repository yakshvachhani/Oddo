// ============================================================
// GET /api/trips/[tripId]    — Get trip detail
// PATCH /api/trips/[tripId]  — Update trip
// DELETE /api/trips/[tripId] — Delete trip
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { requireTripAccess, type TripRole } from '@/lib/auth/tripAccess'
import { parseBody } from '@/lib/validation/parseBody'
import { updateTripSchema } from '@/lib/validation/trip.schema'
import { assertValidTripRange, syncItineraryDays } from '@/lib/trips/tripDates'
import { editConflict, versionGuard } from '@/lib/trips/concurrency'
import { ZONE_DAYS, effectiveStatus } from '@/lib/trips/status'
import type { Trip } from '@/types'

function serializeTrip(trip: {
  id: string; userId: string; title: string; description: string | null
  coverImageUrl: string | null; status: string; startDate: Date; endDate: Date
  totalBudget: object | null; currency: string; createdAt: Date; updatedAt: Date
  itineraryDays?: Array<{ city: { timezone: string | null } | null }>
}, myRole?: TripRole): Trip {
  return {
    ...(myRole ? { myRole } : {}),
    id: trip.id, userId: trip.userId, title: trip.title,
    description: trip.description, coverImageUrl: trip.coverImageUrl,
    status: effectiveStatus(trip),
    startDate: trip.startDate.toISOString().split('T')[0],
    endDate: trip.endDate.toISOString().split('T')[0],
    totalBudget: trip.totalBudget ? trip.totalBudget.toString() : null,
    currency: trip.currency,
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
  }
}

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { role } = await requireTripAccess(request, params.tripId, 'view')
    const trip = await prisma.trip.findUnique({ where: { id: params.tripId }, include: { itineraryDays: ZONE_DAYS } })
    if (!trip) throw new ApiError(404, 'Trip not found.')
    return apiSuccess(serializeTrip(trip, role))
  }
)

export const PATCH = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { role } = await requireTripAccess(request, params.tripId, 'edit')
    const { startDate, endDate, totalBudget, coverImageUrl, confirmRemoveDays, ifUpdatedAt, ...rest } =
      await parseBody(request, updateTripSchema)

    // Amounts are stored as bare numbers; only the currency label lives on the
    // trip. Changing it once amounts exist would relabel them (100 USD would
    // silently become 100 JPY), so refuse.
    if (rest.currency !== undefined) {
      const current = await prisma.trip.findUnique({
        where: { id: params.tripId },
        select: { currency: true, totalBudget: true },
      })
      if (current && current.currency !== rest.currency) {
        const [budgetItems, pricedActivities] = await Promise.all([
          prisma.budgetItem.count({ where: { tripId: params.tripId } }),
          prisma.itineraryItem.count({
            where: { day: { tripId: params.tripId }, estimatedCost: { not: null } },
          }),
        ])
        if (current.totalBudget !== null || budgetItems > 0 || pricedActivities > 0) {
          throw new ApiError(
            409,
            'The currency can\'t be changed once this trip has a budget, expenses or priced activities, because the amounts would be relabelled, not converted.'
          )
        }
      }
    }

    // Dates: validate the resulting range, then change the trip and its
    // itinerary days in one transaction (all or nothing).
    let nextRange: { start: string; end: string } | null = null
    if (startDate || endDate) {
      const cur = await prisma.trip.findUnique({
        where: { id: params.tripId },
        select: { startDate: true, endDate: true },
      })
      if (!cur) throw new ApiError(404, 'Trip not found.')
      const start = startDate ?? cur.startDate.toISOString().split('T')[0]
      const end = endDate ?? cur.endDate.toISOString().split('T')[0]
      assertValidTripRange(start, end)
      if (start !== cur.startDate.toISOString().split('T')[0] || end !== cur.endDate.toISOString().split('T')[0]) {
        nextRange = { start, end }
      }
    }

    const trip = await prisma.$transaction(async (tx) => {
      // Write only if the trip is still the version the form was opened on
      const { count } = await tx.trip.updateMany({
        where: { id: params.tripId, ...versionGuard(ifUpdatedAt) },
        data: {
          ...rest,
          ...(nextRange ? { startDate: new Date(nextRange.start), endDate: new Date(nextRange.end) } : {}),
          ...(totalBudget !== undefined ? { totalBudget: totalBudget ?? null } : {}),
          ...(coverImageUrl !== undefined ? { coverImageUrl } : {}),
        },
      })
      if (count === 0) throw editConflict()
      if (nextRange) {
        await syncItineraryDays(tx, {
          tripId: params.tripId,
          startDate: nextRange.start,
          endDate: nextRange.end,
          confirmRemoveDays: confirmRemoveDays === true,
        })
      }
      return tx.trip.findUniqueOrThrow({ where: { id: params.tripId }, include: { itineraryDays: ZONE_DAYS } })
    })
    return apiSuccess(serializeTrip(trip, role))
  }
)

export const DELETE = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'owner')
    await prisma.trip.delete({ where: { id: params.tripId } })
    return apiSuccess(null)
  }
)
