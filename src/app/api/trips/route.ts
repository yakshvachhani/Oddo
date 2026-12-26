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
import { parseBody } from '@/lib/validation/parseBody'
import { createTripSchema } from '@/lib/validation/trip.schema'
import { dayNumberToDate, tripDurationDays } from '@/lib/utils/date'
import { ZONE_DAYS, effectiveStatus, storedStatusesFor } from '@/lib/trips/status'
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
  itineraryDays?: Array<{ city: { timezone: string | null } | null }>
}, myRole?: TripRole): Trip {
  return {
    ...(myRole ? { myRole } : {}),
    id: trip.id,
    userId: trip.userId,
    title: trip.title,
    description: trip.description,
    coverImageUrl: trip.coverImageUrl,
    status: effectiveStatus(trip),
    startDate: trip.startDate.toISOString().split('T')[0],
    endDate: trip.endDate.toISOString().split('T')[0],
    totalBudget: trip.totalBudget ? trip.totalBudget.toString() : null,
    currency: trip.currency,
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
  }
}

/** 20 when not given, never more than 50. */
function parseLimit(raw: string | null): number {
  if (raw === null) return 20
  if (!/^\d+$/.test(raw) || Number(raw) < 1) throw new ApiError(400, 'limit must be a whole number from 1 to 50.')
  return Math.min(Number(raw), 50)
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAuth(request)

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') ?? undefined
  const limit = parseLimit(searchParams.get('limit'))
  const cursor = searchParams.get('cursor') ?? undefined

  // Trips I own plus trips where I'm an accepted member
  const mine = accessibleTripsWhere(userId)
  const orderBy = [{ createdAt: 'desc' as const }, { id: 'asc' as const }]
  const include = {
    members: { where: { userId, status: 'ACCEPTED' }, select: { role: true }, take: 1 },
    itineraryDays: ZONE_DAYS,
  }

  // The shown status depends on today's date, so a status filter is applied
  // here rather than in the database, before the page is cut
  let matching: string[] | null = null
  if (status) {
    const candidates = await prisma.trip.findMany({
      where: { ...mine, status: { in: storedStatusesFor(status) } },
      orderBy,
      select: { id: true, status: true, startDate: true, endDate: true, itineraryDays: ZONE_DAYS },
    })
    matching = candidates.filter((t) => effectiveStatus(t) === status).map((t) => t.id)
  }

  let pageIds: string[] = []
  if (matching) {
    const from = cursor ? matching.indexOf(cursor) + 1 : 0
    if (!cursor || from > 0) pageIds = matching.slice(from, from + limit + 1)
  }

  const [trips, total] = await Promise.all([
    matching
      ? prisma.trip.findMany({ where: { id: { in: pageIds } }, orderBy, include })
      : prisma.trip.findMany({
          where: mine,
          take: limit + 1,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
          orderBy,
          include,
        }),
    matching ? matching.length : prisma.trip.count({ where: mine }),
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

  const { title, description, startDate, endDate, totalBudget, currency, status } =
    await parseBody(request, createTripSchema)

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
