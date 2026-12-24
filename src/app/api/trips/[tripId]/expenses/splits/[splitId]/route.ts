// ============================================================
// PATCH /api/trips/[tripId]/expenses/splits/[splitId] — Mark a share settled
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripOwnership, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { updateSplitSchema } from '@/lib/validation/tripModules.schema'

export const PATCH = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; splitId: string } }
  ) => {
    await requireTripOwnership(request, params.tripId)
    const { isSettled } = await parseBody(request, updateSplitSchema)

    const { count } = await prisma.expenseSplit.updateMany({
      where: { id: params.splitId, budgetItem: { tripId: params.tripId } },
      data: { isSettled },
    })
    if (count === 0) throw new ApiError(404, 'Split not found.')

    return apiSuccess({ id: params.splitId, isSettled })
  }
)
