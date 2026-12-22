// ============================================================
// PATCH  /api/trips/[tripId]/budget/[itemId] — Update budget item
// DELETE /api/trips/[tripId]/budget/[itemId] — Delete budget item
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
import { updateBudgetItemSchema } from '@/lib/validation/budget.schema'
import type { BudgetItem } from '@/types'

function serializeBudgetItem(item: {
  id: string
  tripId: string
  itineraryItemId: string | null
  category: string
  label: string
  amount: object
  currency: string
  isPaid: boolean
  paidAt: Date | null
  createdAt: Date
}): BudgetItem {
  return {
    id: item.id,
    tripId: item.tripId,
    itineraryItemId: item.itineraryItemId,
    category: item.category as BudgetItem['category'],
    label: item.label,
    amount: item.amount.toString(),
    currency: item.currency,
    isPaid: item.isPaid,
    paidAt: item.paidAt?.toISOString() ?? null,
    createdAt: item.createdAt.toISOString(),
  }
}

export const PATCH = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; itemId: string } }
  ) => {
    await requireTripOwnership(request, params.tripId)

    const item = await prisma.budgetItem.findFirst({
      where: { id: params.itemId, tripId: params.tripId },
    })
    if (!item) throw new ApiError(404, 'Budget item not found.')

    const body = await request.json()
    const result = updateBudgetItemSchema.safeParse(body)
    if (!result.success) {
      throw new ApiError(400, result.error.errors[0]?.message ?? 'Invalid input')
    }

    const { paidAt, isPaid, ...rest } = result.data

    let resolvedPaidAt: Date | null | undefined = undefined
    if (isPaid === false) {
      resolvedPaidAt = null
    } else if (paidAt !== undefined) {
      resolvedPaidAt = paidAt ? new Date(paidAt) : null
    } else if (isPaid === true) {
      resolvedPaidAt = item.paidAt ?? new Date()
    }

    const updated = await prisma.budgetItem.update({
      where: { id: params.itemId },
      data: {
        ...rest,
        ...(isPaid !== undefined ? { isPaid } : {}),
        ...(resolvedPaidAt !== undefined ? { paidAt: resolvedPaidAt } : {}),
      },
    })

    return apiSuccess(serializeBudgetItem(updated))
  }
)

export const DELETE = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; itemId: string } }
  ) => {
    await requireTripOwnership(request, params.tripId)

    const item = await prisma.budgetItem.findFirst({
      where: { id: params.itemId, tripId: params.tripId },
    })
    if (!item) throw new ApiError(404, 'Budget item not found.')

    await prisma.budgetItem.delete({ where: { id: params.itemId } })
    return apiSuccess(null)
  }
)
