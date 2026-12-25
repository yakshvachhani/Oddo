// ============================================================
// PATCH /api/trips/[tripId]/itinerary/days/[dayId] — Update day
// DELETE /api/trips/[tripId]/itinerary/days/[dayId] — Delete day
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import {
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { updateItineraryDaySchema } from '@/lib/validation/itinerary.schema'
import { deleteItemsWithBudget } from '@/lib/trips/itinerary'
import { editConflict, versionGuard } from '@/lib/trips/concurrency'

export const PATCH = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; dayId: string } }
  ) => {
    await requireTripAccess(request, params.tripId, 'edit')

    const body = await request.json()
    const result = updateItineraryDaySchema.safeParse(body)
    if (!result.success) {
      throw new ApiError(400, result.error.errors[0]?.message ?? 'Invalid input')
    }

    // Verify day belongs to this trip
    const day = await prisma.itineraryDay.findFirst({
      where: { id: params.dayId, tripId: params.tripId },
    })
    if (!day) throw new ApiError(404, 'Itinerary day not found.')

    const { count } = await prisma.itineraryDay.updateMany({
      where: { id: params.dayId, ...versionGuard(result.data.ifUpdatedAt) },
      data: {
        cityId: result.data.cityId,
        notes: result.data.notes,
      },
    })
    if (count === 0) throw editConflict()
    const updated = await prisma.itineraryDay.findUniqueOrThrow({ where: { id: params.dayId } })

    return apiSuccess({
      id: updated.id,
      tripId: updated.tripId,
      dayNumber: updated.dayNumber,
      date: updated.date.toISOString().split('T')[0],
      cityId: updated.cityId,
      notes: updated.notes,
      updatedAt: updated.updatedAt.toISOString(),
    })
  }
)

export const DELETE = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; dayId: string } }
  ) => {
    await requireTripAccess(request, params.tripId, 'edit')

    const day = await prisma.itineraryDay.findFirst({
      where: { id: params.dayId, tripId: params.tripId },
    })
    if (!day) throw new ApiError(404, 'Itinerary day not found.')

    // Remove the day's items with their linked budget rows, then the day
    await prisma.$transaction(async (tx) => {
      await deleteItemsWithBudget(tx, { dayId: params.dayId })
      await tx.itineraryDay.delete({ where: { id: params.dayId } })
    })
    return apiSuccess(null)
  }
)
