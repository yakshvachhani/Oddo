// ============================================================
// GET /api/trips/[tripId]    — Get trip detail
// PATCH /api/trips/[tripId]  — Update trip
// DELETE /api/trips/[tripId] — Delete trip
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireAuth,
  requireTripOwnership,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { updateTripSchema } from '@/lib/validation/trip.schema'
import { computeTripStatus } from '@/lib/utils/date'
import type { Trip } from '@/types'

function serializeTrip(trip: {
  id: string; userId: string; title: string; description: string | null
  coverImageUrl: string | null; status: string; startDate: Date; endDate: Date
  totalBudget: object | null; currency: string; createdAt: Date; updatedAt: Date
}): Trip {
  const startDate = trip.startDate.toISOString().split('T')[0]
  const endDate = trip.endDate.toISOString().split('T')[0]

  return {
    id: trip.id, userId: trip.userId, title: trip.title,
    description: trip.description, coverImageUrl: trip.coverImageUrl,
    status: computeTripStatus(startDate, endDate, trip.status),
    startDate,
    endDate,
    totalBudget: trip.totalBudget ? trip.totalBudget.toString() : null,
    currency: trip.currency,
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
  }
}

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { userId } = await requireAuth(request)
    const trip = await prisma.trip.findUnique({ where: { id: params.tripId } })
    if (!trip) throw new ApiError(404, 'Trip not found.')
    if (trip.userId !== userId) throw new ApiError(403, 'Access denied.')
    return apiSuccess(serializeTrip(trip))
  }
)

export const PATCH = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripOwnership(request, params.tripId)
    const existing = await prisma.trip.findUnique({ where: { id: params.tripId } })
    if (!existing) throw new ApiError(404, 'Trip not found.')

    const body = await request.json()
    const result = updateTripSchema.safeParse(body)
    if (!result.success) throw new ApiError(400, result.error.errors[0]?.message ?? 'Invalid input')

    const { startDate, endDate, totalBudget, coverImageUrl, status, ...rest } = result.data

    const effectiveStartDate = startDate ?? existing.startDate.toISOString().split('T')[0]
    const effectiveEndDate = endDate ?? existing.endDate.toISOString().split('T')[0]

    const startMs = new Date(effectiveStartDate).getTime()
    const endMs = new Date(effectiveEndDate).getTime()
    if (endMs <= startMs) {
      throw new ApiError(400, 'End date must be after start date')
    }
    const diffDays = (endMs - startMs) / (1000 * 60 * 60 * 24)
    if (diffDays > 365) {
      throw new ApiError(400, 'Trip duration cannot exceed 365 days')
    }

    const derivedStatus = computeTripStatus(
      effectiveStartDate,
      effectiveEndDate,
      status ?? existing.status
    )

    const trip = await prisma.trip.update({
      where: { id: params.tripId },
      data: {
        ...rest,
        status: derivedStatus,
        ...(startDate ? { startDate: new Date(startDate) } : {}),
        ...(endDate ? { endDate: new Date(endDate) } : {}),
        ...(totalBudget !== undefined ? { totalBudget: totalBudget ?? null } : {}),
        ...(coverImageUrl !== undefined ? { coverImageUrl } : {}),
      },
    })
    return apiSuccess(serializeTrip(trip))
  }
)

export const DELETE = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripOwnership(request, params.tripId)
    await prisma.trip.delete({ where: { id: params.tripId } })
    return apiSuccess(null)
  }
)
