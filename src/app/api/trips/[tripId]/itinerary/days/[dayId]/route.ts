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

    const updated = await prisma.itineraryDay.update({
      where: { id: params.dayId },
      data: {
        cityId: result.data.cityId,
        notes: result.data.notes,
      },
    })

    return apiSuccess({
      id: updated.id,
      tripId: updated.tripId,
      dayNumber: updated.dayNumber,
      date: updated.date.toISOString().split('T')[0],
      cityId: updated.cityId,
      notes: updated.notes,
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
