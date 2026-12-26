// ============================================================
// PATCH  /api/.../items/[itemId] — Update itinerary item
// DELETE /api/.../items/[itemId] — Delete itinerary item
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
import { updateItineraryItemSchema } from '@/lib/validation/itinerary.schema'
import { assertActivityAvailable } from '@/lib/trips/places'
import { deleteItemsWithBudget } from '@/lib/trips/itinerary'
import { editConflict, versionGuard } from '@/lib/trips/concurrency'

export const PATCH = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; dayId: string; itemId: string } }
  ) => {
    await requireTripAccess(request, params.tripId, 'edit')

    const item = await prisma.itineraryItem.findFirst({
      // Scope to the owned trip: the day must belong to params.tripId
      where: { id: params.itemId, dayId: params.dayId, day: { tripId: params.tripId } },
    })
    if (!item) throw new ApiError(404, 'Itinerary item not found.')

    const { estimatedCost, ifUpdatedAt, ...rest } = await parseBody(request, updateItineraryItemSchema)
    if (rest.activityId && rest.activityId !== item.activityId) await assertActivityAvailable(rest.activityId)

    const updated = await prisma.$transaction(async (tx) => {
      // Only writes if the item is still the version the form was opened on
      const { count } = await tx.itineraryItem.updateMany({
        where: { id: params.itemId, ...versionGuard(ifUpdatedAt) },
        data: {
          ...rest,
          ...(estimatedCost !== undefined ? { estimatedCost } : {}),
        },
      })
      if (count === 0) throw editConflict()
      const updatedItem = await tx.itineraryItem.findUniqueOrThrow({
        where: { id: params.itemId },
        include: { activity: { select: { id: true, name: true, rating: true } } },
      })

      // Sync linked BudgetItem if cost changed
      if (estimatedCost !== undefined) {
        const linkedBudget = await tx.budgetItem.findFirst({
          where: { itineraryItemId: params.itemId },
        })
        if (linkedBudget && estimatedCost && estimatedCost > 0) {
          await tx.budgetItem.update({
            where: { id: linkedBudget.id },
            data: {
              amount: estimatedCost,
              label: rest.title ?? updatedItem.title,
            },
          })
        } else if (!estimatedCost && linkedBudget) {
          await tx.budgetItem.delete({ where: { id: linkedBudget.id } })
        }
      }

      return updatedItem
    })

    return apiSuccess({
      id: updated.id, dayId: updated.dayId,
      activityId: updated.activityId,
      activity: updated.activity
        ? { id: updated.activity.id, name: updated.activity.name,
            rating: updated.activity.rating?.toString() ?? null }
        : null,
      title: updated.title, description: updated.description,
      category: updated.category,
      startTime: updated.startTime, endTime: updated.endTime,
      durationMinutes: updated.durationMinutes,
      estimatedCost: updated.estimatedCost?.toString() ?? null,
      currency: updated.currency,
      sortOrder: updated.sortOrder, notes: updated.notes,
      latitude: updated.latitude?.toString() ?? null,
      longitude: updated.longitude?.toString() ?? null,
      placeId: updated.placeId,
      updatedAt: updated.updatedAt.toISOString(),
    })
  }
)

export const DELETE = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; dayId: string; itemId: string } }
  ) => {
    await requireTripAccess(request, params.tripId, 'edit')

    const item = await prisma.itineraryItem.findFirst({
      // Scope to the owned trip: the day must belong to params.tripId
      where: { id: params.itemId, dayId: params.dayId, day: { tripId: params.tripId } },
    })
    if (!item) throw new ApiError(404, 'Itinerary item not found.')

    // BR-09: Deleting an item deletes its linked BudgetItem
    await prisma.$transaction((tx) => deleteItemsWithBudget(tx, { id: params.itemId }))
    return apiSuccess(null)
  }
)
