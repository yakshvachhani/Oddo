// ============================================================
// GET  /api/trips/[tripId]/expenses — Roster + shared (split) expenses
// POST /api/trips/[tripId]/expenses — Log a shared expense with splits
// ------------------------------------------------------------
// Shared expenses are BudgetItems with paidByEmail set, so they also
// count toward the regular budget summary. Delete via the budget
// item route (splits cascade).
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { groupExpenseSchema } from '@/lib/validation/tripModules.schema'
import { getTripRoster } from '@/lib/trips/roster'
import { buildExpenseSplits, validateSplitInput } from '@/features/budget/debtCalculator'
import type { BudgetCategory, GroupExpense, GroupExpensesResponse } from '@/types'

type ExpenseRow = {
  id: string; label: string; category: string; amount: object; currency: string
  paidByEmail: string | null; isPaid: boolean; createdAt: Date
  splits: Array<{ id: string; memberEmail: string; amount: object; percentage: object | null; isSettled: boolean }>
}

function serializeExpense(row: ExpenseRow): GroupExpense {
  return {
    id: row.id,
    label: row.label,
    category: row.category as BudgetCategory,
    amount: row.amount.toString(),
    currency: row.currency,
    paidByEmail: row.paidByEmail ?? '',
    isPaid: row.isPaid,
    createdAt: row.createdAt.toISOString(),
    splits: row.splits.map((s) => ({
      id: s.id,
      memberEmail: s.memberEmail,
      amount: s.amount.toString(),
      percentage: s.percentage?.toString() ?? null,
      isSettled: s.isSettled,
    })),
  }
}

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'view')

    const [trip, members, rows] = await Promise.all([
      prisma.trip.findUnique({ where: { id: params.tripId }, select: { currency: true } }),
      // includeFormer: people who left keep their name on past expenses
      getTripRoster(params.tripId, { includeFormer: true }),
      prisma.budgetItem.findMany({
        where: { tripId: params.tripId, paidByEmail: { not: null } },
        include: { splits: { orderBy: { createdAt: 'asc' } } },
        orderBy: { createdAt: 'desc' },
      }),
    ])

    const response: GroupExpensesResponse = {
      currency: trip?.currency ?? 'USD',
      members,
      expenses: rows.map(serializeExpense),
    }
    return apiSuccess(response)
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'edit')
    const data = await parseBody(request, groupExpenseSchema)

    const [trip, roster] = await Promise.all([
      prisma.trip.findUnique({ where: { id: params.tripId }, select: { currency: true } }),
      getTripRoster(params.tripId),
    ])

    const rosterEmails = new Set(roster.map((m) => m.email))
    const paidBy = data.paidByEmail.toLowerCase()
    const participants = Array.from(new Set(data.participantEmails.map((e) => e.toLowerCase())))
    if (!rosterEmails.has(paidBy)) throw new ApiError(400, 'Payer must be a trip member.')
    if (participants.some((e) => !rosterEmails.has(e))) {
      throw new ApiError(400, 'Every participant must be a trip member.')
    }

    const customValues = Object.fromEntries(
      Object.entries(data.customValues ?? {}).map(([k, v]) => [k.toLowerCase(), v])
    )
    const splitError = validateSplitInput(data.amount, participants, data.splitType, customValues)
    if (splitError) throw new ApiError(400, splitError)

    const shares = buildExpenseSplits(data.amount, participants, data.splitType, customValues)

    const created = await prisma.budgetItem.create({
      data: {
        tripId: params.tripId,
        category: data.category,
        label: data.label,
        amount: data.amount,
        currency: trip?.currency ?? 'USD',
        isPaid: data.isPaid,
        paidAt: data.isPaid ? new Date() : null,
        paidByEmail: paidBy,
        splits: {
          create: shares.map((s) => ({
            memberEmail: s.memberId,
            amount: s.amount,
            percentage: s.percentage ?? null,
            // The payer's own share is settled by definition
            isSettled: s.memberId === paidBy,
          })),
        },
      },
      include: { splits: { orderBy: { createdAt: 'asc' } } },
    })

    return apiSuccess(serializeExpense(created), 201)
  }
)
