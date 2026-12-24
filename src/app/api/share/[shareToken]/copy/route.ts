// ============================================================
// POST /api/share/[shareToken]/copy — Copy a shared trip to user's trips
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
import { isValidShareToken } from '@/lib/utils/share'
import type { Trip } from '@/types'

export const POST = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { shareToken: string } }
  ) => {
    const { userId } = await requireAuth(request)

    if (!isValidShareToken(params.shareToken)) {
      throw new ApiError(404, 'This share link is invalid or has expired.')
    }

    const tripShare = await prisma.tripShare.findUnique({
      where: { shareToken: params.shareToken },
      include: {
        trip: {
          include: {
            itineraryDays: {
              include: {
                items: true,
              },
            },
          },
        },
      },
    })

    if (!tripShare || !tripShare.isActive) {
      throw new ApiError(404, 'This share link is invalid or has expired.')
    }

    const sourceTrip = tripShare.trip

    // Clone trip and all days/items into new trip owned by userId
    const newTrip = await prisma.$transaction(async (tx) => {
      const createdTrip = await tx.trip.create({
        data: {
          userId,
          title: `${sourceTrip.title} (Copy)`,
          description: sourceTrip.description,
          coverImageUrl: sourceTrip.coverImageUrl,
          status: 'DRAFT',
          startDate: sourceTrip.startDate,
          endDate: sourceTrip.endDate,
          totalBudget: sourceTrip.totalBudget,
          currency: sourceTrip.currency,
        },
      })

      for (const day of sourceTrip.itineraryDays) {
        const createdDay = await tx.itineraryDay.create({
          data: {
            tripId: createdTrip.id,
            cityId: day.cityId,
            dayNumber: day.dayNumber,
            date: day.date,
            notes: day.notes,
          },
        })

        if (day.items.length > 0) {
          await tx.itineraryItem.createMany({
            data: day.items.map((item) => ({
              dayId: createdDay.id,
              activityId: item.activityId,
              title: item.title,
              description: item.description,
              category: item.category,
              startTime: item.startTime,
              endTime: item.endTime,
              durationMinutes: item.durationMinutes,
              estimatedCost: item.estimatedCost,
              currency: item.currency,
              sortOrder: item.sortOrder,
              notes: item.notes,
              latitude: item.latitude,
              longitude: item.longitude,
              placeId: item.placeId,
            })),
          })
        }
      }

      return createdTrip
    })

    const serialized: Trip = {
      id: newTrip.id,
      userId: newTrip.userId,
      title: newTrip.title,
      description: newTrip.description,
      coverImageUrl: newTrip.coverImageUrl,
      status: newTrip.status as Trip['status'],
      startDate: newTrip.startDate.toISOString().split('T')[0],
      endDate: newTrip.endDate.toISOString().split('T')[0],
      totalBudget: newTrip.totalBudget ? newTrip.totalBudget.toString() : null,
      currency: newTrip.currency,
      createdAt: newTrip.createdAt.toISOString(),
      updatedAt: newTrip.updatedAt.toISOString(),
    }

    return apiSuccess(serialized, 201)
  }
)
