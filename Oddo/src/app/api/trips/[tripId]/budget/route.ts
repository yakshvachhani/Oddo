// ============================================================
// GET    /api/trips/[tripId]/budget           — Budget summary
// POST   /api/trips/[tripId]/budget           — Add standalone item
// PATCH  /api/trips/[tripId]/budget/[itemId]  — Update item
// DELETE /api/trips/[tripId]/budget/[itemId]  — Delete item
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
import { createBudgetItemSchema } from '@/lib/validation/budget.schema'
import { computeBudgetSummary } from '@/lib/utils/budget'
import type { BudgetItem } from '@/types'

function serializeBudgetItem(item: {
  id: string; tripId: string; itineraryItemId: string | null
  category: string; label: string; amount: object; currency: string
  isPaid: boolean; paidAt: Date | null; createdAt: Date
}): BudgetItem {
  return {
    id: item.id, tripId: item.tripId,
    itineraryItemId: item.itineraryItemId,
    category: item.category as BudgetItem['category'],
    label: item.label, amount: item.amount.toString(),
    currency: item.currency, isPaid: item.isPaid,
    paidAt: item.paidAt?.toISOString() ?? null,
    createdAt: item.createdAt.toISOString(),
  }
}

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { userId } = await requireTripOwnership(request, params.tripId)

    const trip = await prisma.trip.findUnique({
      where: { id: params.tripId },
      select: { totalBudget: true, currency: true },
    })

    const rawItems = await prisma.budgetItem.findMany({
      where: { tripId: params.tripId },
      orderBy: { createdAt: 'asc' },
    })

    const items = rawItems.map(serializeBudgetItem)
    const summary = computeBudgetSummary(
      params.tripId,
      trip?.currency ?? 'USD',
      trip?.totalBudget?.toString() ?? null,
      items
    )

    return apiSuccess(summary)
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripOwnership(request, params.tripId)

    const body = await request.json()
    const result = createBudgetItemSchema.safeParse(body)
    if (!result.success) {
      throw new ApiError(400, result.error.errors[0]?.message ?? 'Invalid input')
    }

    const trip = await prisma.trip.findUnique({
      where: { id: params.tripId },
      select: { currency: true },
    })

    const isPaid = result.data.isPaid ?? false

    const item = await prisma.budgetItem.create({
      data: {
        tripId: params.tripId,
        category: result.data.category,
        label: result.data.label,
        amount: result.data.amount,
        currency: result.data.currency ?? trip?.currency ?? 'USD',
        isPaid,
        paidAt: isPaid ? new Date() : null,
      },
    })

    return apiSuccess(serializeBudgetItem(item), 201)
  }
)
