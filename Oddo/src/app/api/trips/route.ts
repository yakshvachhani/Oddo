// ============================================================
// GET /api/trips — List user's trips
// POST /api/trips — Create a new trip
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireAuth,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { createTripSchema } from '@/lib/validation/trip.schema'
import { computeTripStatus, dayNumberToDate, tripDurationDays } from '@/lib/utils/date'
import type { Trip, TripStatus } from '@/types'

const VALID_TRIP_STATUSES: TripStatus[] = [
  'DRAFT',
  'PLANNED',
  'ONGOING',
  'COMPLETED',
  'CANCELLED',
]

function serializeTrip(trip: {
  id: string
  userId: string
  title: string
  description: string | null
  coverImageUrl: string | null
  status: string
  startDate: Date
  endDate: Date
  totalBudget: object | null
  currency: string
  createdAt: Date
  updatedAt: Date
}): Trip {
  const startDate = trip.startDate.toISOString().split('T')[0]
  const endDate = trip.endDate.toISOString().split('T')[0]

  return {
    id: trip.id,
    userId: trip.userId,
    title: trip.title,
    description: trip.description,
    coverImageUrl: trip.coverImageUrl,
    status: computeTripStatus(startDate, endDate, trip.status),
    startDate,
    endDate,
    totalBudget: trip.totalBudget ? trip.totalBudget.toString() : null,
    currency: trip.currency,
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
  }
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAuth(request)

  const { searchParams } = new URL(request.url)
  const rawStatus = searchParams.get('status')
  const limit = Math.min(Math.max(parseInt(searchParams.get('limit') ?? '20', 10) || 20, 1), 50)
  const cursor = searchParams.get('cursor') ?? undefined

  if (rawStatus) {
    if (!VALID_TRIP_STATUSES.includes(rawStatus as TripStatus)) {
      throw new ApiError(400, 'Invalid trip status filter.')
    }

    // Filter after deriving auto-status so ONGOING / COMPLETED / PLANNED stay accurate
    const allTrips = await prisma.trip.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    })

    const matchingTrips = allTrips
      .map(serializeTrip)
      .filter((trip) => trip.status === rawStatus)

    const startIndex = cursor
      ? Math.max(matchingTrips.findIndex((trip) => trip.id === cursor) + 1, 0)
      : 0

    const paged = matchingTrips.slice(startIndex, startIndex + limit + 1)
    const hasMore = paged.length > limit
    const items = hasMore ? paged.slice(0, limit) : paged
    const nextCursor = hasMore ? items[items.length - 1].id : null

    return apiSuccess({
      trips: items,
      nextCursor,
      total: matchingTrips.length,
    })
  }

  const where = { userId }

  const [trips, total] = await Promise.all([
    prisma.trip.findMany({
      where,
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { createdAt: 'desc' },
    }),
    prisma.trip.count({ where }),
  ])

  const hasMore = trips.length > limit
  const items = hasMore ? trips.slice(0, limit) : trips
  const nextCursor = hasMore ? items[items.length - 1].id : null

  return apiSuccess({
    trips: items.map(serializeTrip),
    nextCursor,
    total,
  })
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAuth(request)

  const body = await request.json()
  const result = createTripSchema.safeParse(body)
  if (!result.success) {
    throw new ApiError(400, result.error.errors[0]?.message ?? 'Invalid input')
  }

  const { title, description, startDate, endDate, totalBudget, currency, status } =
    result.data

  const derivedStatus = computeTripStatus(startDate, endDate, status ?? 'DRAFT')

  // Create the trip AND auto-generate itinerary days in a transaction
  const durationDays = tripDurationDays(startDate, endDate)

  const trip = await prisma.$transaction(async (tx) => {
    const newTrip = await tx.trip.create({
      data: {
        userId,
        title,
        description,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        totalBudget: totalBudget ?? null,
        currency: currency ?? 'USD',
        status: derivedStatus,
      },
    })

    // Auto-create one ItineraryDay per day in the trip
    const days = Array.from({ length: durationDays }, (_, i) => ({
      tripId: newTrip.id,
      dayNumber: i + 1,
      date: new Date(dayNumberToDate(startDate, i + 1)),
    }))

    await tx.itineraryDay.createMany({ data: days })

    return newTrip
  })

  return apiSuccess(serializeTrip(trip), 201)
})
