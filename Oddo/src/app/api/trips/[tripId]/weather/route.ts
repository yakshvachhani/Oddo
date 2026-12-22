// ============================================================
// GET /api/trips/[tripId]/weather
// Feature 9: Batch weather forecasts for all itinerary days
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { getWeatherForDays } from '@/lib/weather/open-meteo'
import type { TripWeatherResponse } from '@/types/weather'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'VIEWER')

    const days = await prisma.itineraryDay.findMany({
      where: { tripId: params.tripId },
      orderBy: { dayNumber: 'asc' },
      select: {
        id: true,
        date: true,
        city: {
          select: {
            latitude: true,
            longitude: true,
          },
        },
      },
    })

    const byDayId = await getWeatherForDays(
      days.map((d) => ({
        id: d.id,
        date: d.date.toISOString().split('T')[0],
        latitude: d.city?.latitude ? parseFloat(d.city.latitude.toString()) : null,
        longitude: d.city?.longitude ? parseFloat(d.city.longitude.toString()) : null,
      }))
    )

    const payload: TripWeatherResponse = {
      tripId: params.tripId,
      byDayId,
    }

    return apiSuccess(payload)
  }
)
