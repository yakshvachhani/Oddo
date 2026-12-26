// ============================================================
// GET /api/share/[shareToken] — Public trip view (NO auth required)
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { isValidShareToken } from '@/lib/utils/share'
import { effectiveStatus } from '@/lib/trips/status'
import type { ItineraryDay, City, ItineraryItem } from '@/types'

export const GET = withErrorHandler(
  async (
    _request: NextRequest,
    { params }: { params: { shareToken: string } }
  ) => {
    if (!isValidShareToken(params.shareToken)) {
      throw new ApiError(404, 'This share link is invalid or has expired.')
    }

    const tripShare = await prisma.tripShare.findUnique({
      where: { shareToken: params.shareToken },
      include: {
        trip: {
          include: {
            user: {
              select: { fullName: true, avatarUrl: true, suspendedAt: true },
            },
            itineraryDays: {
              orderBy: { dayNumber: 'asc' },
              include: {
                city: true,
                items: {
                  orderBy: { sortOrder: 'asc' },
                  include: {
                    activity: { select: { id: true, name: true, rating: true } },
                  },
                },
              },
            },
          },
        },
      },
    })

    // A suspended owner's links stop working until they are restored
    if (!tripShare || !tripShare.isActive || tripShare.trip.user.suspendedAt) {
      throw new ApiError(404, 'This share link is invalid or has expired.')
    }

    // Check expiry
    if (tripShare.expiresAt && tripShare.expiresAt < new Date()) {
      throw new ApiError(404, 'This share link has expired.')
    }

    const { trip } = tripShare

    const days: ItineraryDay[] = trip.itineraryDays.map((day) => ({
      id: day.id,
      tripId: day.tripId,
      dayNumber: day.dayNumber,
      date: day.date.toISOString().split('T')[0],
      city: day.city
        ? ({
            id: day.city.id, name: day.city.name, country: day.city.country,
            countryCode: day.city.countryCode, description: day.city.description,
            imageUrl: day.city.imageUrl,
            latitude: day.city.latitude?.toString() ?? null,
            longitude: day.city.longitude?.toString() ?? null,
            timezone: day.city.timezone,
          } as City)
        : null,
      notes: null, // hide private notes in public view
      items: day.items.map(
        (item): ItineraryItem => ({
          id: item.id, dayId: item.dayId, activityId: item.activityId,
          activity: item.activity
            ? { id: item.activity.id, name: item.activity.name,
                rating: item.activity.rating?.toString() ?? null }
            : null,
          title: item.title, description: item.description,
          category: item.category as ItineraryItem['category'],
          startTime: item.startTime, endTime: item.endTime,
          durationMinutes: item.durationMinutes,
          estimatedCost: null, // hide costs in public view
          currency: item.currency, sortOrder: item.sortOrder,
          notes: null, // hide private notes
          latitude: item.latitude?.toString() ?? null,
          longitude: item.longitude?.toString() ?? null,
          placeId: item.placeId,
        })
      ),
    }))

    return apiSuccess({
      trip: {
        id: trip.id, userId: trip.userId, title: trip.title,
        description: trip.description, coverImageUrl: trip.coverImageUrl,
        status: effectiveStatus(trip), currency: trip.currency,
        startDate: trip.startDate.toISOString().split('T')[0],
        endDate: trip.endDate.toISOString().split('T')[0],
        totalBudget: null, // hidden in public view
        createdAt: trip.createdAt.toISOString(),
        updatedAt: trip.updatedAt.toISOString(),
        owner: {
          fullName: trip.user.fullName,
          avatarUrl: trip.user.avatarUrl,
        },
      },
      days,
      shareToken: params.shareToken,
    })
  }
)
