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
import { updateTripSchema } from '@/lib/validation/trip.schema'
import type { Trip } from '@/types'

function serializeTrip(trip: {
  id: string; userId: string; title: string; description: string | null
  coverImageUrl: string | null; status: string; startDate: Date; endDate: Date
  totalBudget: object | null; currency: string; createdAt: Date; updatedAt: Date
}, myRole?: TripRole): Trip {
  return {
    ...(myRole ? { myRole } : {}),
    id: trip.id, userId: trip.userId, title: trip.title,
    description: trip.description, coverImageUrl: trip.coverImageUrl,
    status: trip.status as Trip['status'],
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
    const trip = await prisma.trip.findUnique({ where: { id: params.tripId } })
    if (!trip) throw new ApiError(404, 'Trip not found.')
    return apiSuccess(serializeTrip(trip, role))
  }
)

export const PATCH = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { role } = await requireTripAccess(request, params.tripId, 'edit')
    const body = await request.json()
    const result = updateTripSchema.safeParse(body)
    if (!result.success) throw new ApiError(400, result.error.errors[0]?.message ?? 'Invalid input')

    const { startDate, endDate, totalBudget, coverImageUrl, ...rest } = result.data
    const trip = await prisma.trip.update({
      where: { id: params.tripId },
      data: {
        ...rest,
        ...(startDate ? { startDate: new Date(startDate) } : {}),
        ...(endDate ? { endDate: new Date(endDate) } : {}),
        ...(totalBudget !== undefined ? { totalBudget: totalBudget ?? null } : {}),
        ...(coverImageUrl !== undefined ? { coverImageUrl } : {}),
      },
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
