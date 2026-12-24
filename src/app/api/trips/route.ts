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
import { accessibleTripsWhere, type TripRole } from '@/lib/auth/tripAccess'
import { createTripSchema } from '@/lib/validation/trip.schema'
import { dayNumberToDate, tripDurationDays } from '@/lib/utils/date'
import type { Trip } from '@/types'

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
}, myRole?: TripRole): Trip {
  return {
    ...(myRole ? { myRole } : {}),
    id: trip.id,
    userId: trip.userId,
    title: trip.title,
    description: trip.description,
    coverImageUrl: trip.coverImageUrl,
    status: trip.status as Trip['status'],
    startDate: trip.startDate.toISOString().split('T')[0],
    endDate: trip.endDate.toISOString().split('T')[0],
    totalBudget: trip.totalBudget ? trip.totalBudget.toString() : null,
    currency: trip.currency,
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
  }
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAuth(request)

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') ?? undefined
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20', 10), 50)
  const cursor = searchParams.get('cursor') ?? undefined

  // Trips I own plus trips where I'm an accepted member
  const where = {
    ...accessibleTripsWhere(userId),
    ...(status ? { status } : {}),
  }

  const [trips, total] = await Promise.all([
    prisma.trip.findMany({
      where,
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { createdAt: 'desc' },
      include: { members: { where: { userId, status: 'ACCEPTED' }, select: { role: true }, take: 1 } },
    }),
    prisma.trip.count({ where }),
  ])

  const hasMore = trips.length > limit
  const items = hasMore ? trips.slice(0, limit) : trips
  const nextCursor = hasMore ? items[items.length - 1].id : null

  return apiSuccess({
    trips: items.map((t) =>
      serializeTrip(t, t.userId === userId ? 'OWNER' : t.members[0]?.role === 'EDITOR' ? 'EDITOR' : 'VIEWER')
    ),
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
        status: status ?? 'DRAFT',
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

  return apiSuccess(serializeTrip(trip, 'OWNER'), 201)
})
