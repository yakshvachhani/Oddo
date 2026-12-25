// ============================================================
// GET /api/trips/[tripId]/itinerary — Full itinerary for a trip
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import {
  withErrorHandler,
  apiSuccess,
} from '@/lib/auth/helpers'
import type { ItineraryDay, ItineraryItem, City } from '@/types'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'view')

    const days = await prisma.itineraryDay.findMany({
      where: { tripId: params.tripId },
      orderBy: { dayNumber: 'asc' },
      include: {
        city: true,
        items: {
          orderBy: { sortOrder: 'asc' },
          include: { activity: { select: { id: true, name: true, rating: true } } },
        },
      },
    })

    const serializedDays: ItineraryDay[] = days.map((day) => ({
      id: day.id,
      tripId: day.tripId,
      dayNumber: day.dayNumber,
      date: day.date.toISOString().split('T')[0],
      city: day.city
        ? ({
            id: day.city.id,
            name: day.city.name,
            country: day.city.country,
            countryCode: day.city.countryCode,
            description: day.city.description,
            imageUrl: day.city.imageUrl,
            latitude: day.city.latitude?.toString() ?? null,
            longitude: day.city.longitude?.toString() ?? null,
            timezone: day.city.timezone,
          } as City)
        : null,
      notes: day.notes,
      updatedAt: day.updatedAt.toISOString(),
      items: day.items.map(
        (item): ItineraryItem => ({
          id: item.id,
          dayId: item.dayId,
          activityId: item.activityId,
          activity: item.activity
            ? {
                id: item.activity.id,
                name: item.activity.name,
                rating: item.activity.rating?.toString() ?? null,
              }
            : null,
          title: item.title,
          description: item.description,
          category: item.category as ItineraryItem['category'],
          startTime: item.startTime,
          endTime: item.endTime,
          durationMinutes: item.durationMinutes,
          estimatedCost: item.estimatedCost?.toString() ?? null,
          currency: item.currency,
          sortOrder: item.sortOrder,
          notes: item.notes,
          latitude: item.latitude?.toString() ?? null,
          longitude: item.longitude?.toString() ?? null,
          placeId: item.placeId,
          updatedAt: item.updatedAt.toISOString(),
        })
      ),
    }))

    return apiSuccess({ tripId: params.tripId, days: serializedDays })
  }
)
