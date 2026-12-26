// ============================================================
// GET  /api/trips/[tripId]/itinerary/days/[dayId]/items  — List items
// POST /api/trips/[tripId]/itinerary/days/[dayId]/items  — Create item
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
import { parseBody } from '@/lib/validation/parseBody'
import { createItineraryItemSchema } from '@/lib/validation/itinerary.schema'
import { assertActivityAvailable } from '@/lib/trips/places'
import { createItemWithBudget } from '@/lib/trips/itinerary'
import type { ItineraryItem } from '@/types'

function serializeItem(item: {
  id: string; dayId: string; activityId: string | null
  activity?: { id: string; name: string; rating: object | null } | null
  title: string; description: string | null; category: string
  startTime: string | null; endTime: string | null
  durationMinutes: number | null; estimatedCost: object | null
  currency: string; sortOrder: number; notes: string | null
  latitude: object | null; longitude: object | null; placeId: string | null
  updatedAt: Date
}): ItineraryItem {
  return {
    id: item.id, dayId: item.dayId, activityId: item.activityId,
    activity: item.activity
      ? { id: item.activity.id, name: item.activity.name,
          rating: item.activity.rating?.toString() ?? null }
      : null,
    title: item.title, description: item.description,
    category: item.category as ItineraryItem['category'],
    startTime: item.startTime, endTime: item.endTime,
    durationMinutes: item.durationMinutes,
    estimatedCost: item.estimatedCost?.toString() ?? null,
    currency: item.currency, sortOrder: item.sortOrder, notes: item.notes,
    latitude: item.latitude?.toString() ?? null,
    longitude: item.longitude?.toString() ?? null,
    placeId: item.placeId,
    updatedAt: item.updatedAt.toISOString(),
  }
}

export const GET = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; dayId: string } }
  ) => {
    await requireTripAccess(request, params.tripId, 'view')

    const day = await prisma.itineraryDay.findFirst({
      where: { id: params.dayId, tripId: params.tripId },
    })
    if (!day) throw new ApiError(404, 'Itinerary day not found.')

    const items = await prisma.itineraryItem.findMany({
      where: { dayId: params.dayId },
      orderBy: { sortOrder: 'asc' },
      include: { activity: { select: { id: true, name: true, rating: true } } },
    })

    return apiSuccess({ items: items.map(serializeItem) })
  }
)

export const POST = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; dayId: string } }
  ) => {
    await requireTripAccess(request, params.tripId, 'edit')

    const day = await prisma.itineraryDay.findFirst({
      where: { id: params.dayId, tripId: params.tripId },
    })
    if (!day) throw new ApiError(404, 'Itinerary day not found.')

    const data = await parseBody(request, createItineraryItemSchema)
    if (data.activityId) await assertActivityAvailable(data.activityId)

    const trip = await prisma.trip.findUnique({
      where: { id: params.tripId },
      select: { currency: true },
    })

    // Create item (and auto-create BudgetItem if cost provided) in a transaction
    const item = await prisma.$transaction((tx) =>
      createItemWithBudget(tx, {
        tripId: params.tripId,
        dayId: params.dayId,
        tripCurrency: trip?.currency ?? 'USD',
        data,
      })
    )

    return apiSuccess(serializeItem(item), 201)
  }
)
