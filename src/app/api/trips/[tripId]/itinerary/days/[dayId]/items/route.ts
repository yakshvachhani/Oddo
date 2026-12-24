// ============================================================
// GET  /api/trips/[tripId]/itinerary/days/[dayId]/items  — List items
// POST /api/trips/[tripId]/itinerary/days/[dayId]/items  — Create item
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireTripOwnership,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { createItineraryItemSchema } from '@/lib/validation/itinerary.schema'
import type { ItineraryItem } from '@/types'

function serializeItem(item: {
  id: string; dayId: string; activityId: string | null
  activity?: { id: string; name: string; rating: object | null } | null
  title: string; description: string | null; category: string
  startTime: string | null; endTime: string | null
  durationMinutes: number | null; estimatedCost: object | null
  currency: string; sortOrder: number; notes: string | null
  latitude: object | null; longitude: object | null; placeId: string | null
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
  }
}

export const GET = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; dayId: string } }
  ) => {
    await requireTripOwnership(request, params.tripId)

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
    await requireTripOwnership(request, params.tripId)

    const day = await prisma.itineraryDay.findFirst({
      where: { id: params.dayId, tripId: params.tripId },
    })
    if (!day) throw new ApiError(404, 'Itinerary day not found.')

    const body = await request.json()
    const result = createItineraryItemSchema.safeParse(body)
    if (!result.success) {
      throw new ApiError(400, result.error.errors[0]?.message ?? 'Invalid input')
    }

    const { estimatedCost, ...rest } = result.data

    // Create item (and auto-create BudgetItem if cost provided) in a transaction
    const trip = await prisma.trip.findUnique({
      where: { id: params.tripId },
      select: { currency: true },
    })

    const item = await prisma.$transaction(async (tx) => {
      const newItem = await tx.itineraryItem.create({
        data: {
          dayId: params.dayId,
          estimatedCost: estimatedCost ?? null,
          ...rest,
        },
        include: { activity: { select: { id: true, name: true, rating: true } } },
      })

      // BR-13: Auto-create budget item if cost provided
      if (estimatedCost && estimatedCost > 0) {
        await tx.budgetItem.create({
          data: {
            tripId: params.tripId,
            itineraryItemId: newItem.id,
            category: 'ACTIVITY',
            label: newItem.title,
            amount: estimatedCost,
            currency: rest.currency ?? trip?.currency ?? 'USD',
          },
        })
      }

      return newItem
    })

    return apiSuccess(serializeItem(item), 201)
  }
)
