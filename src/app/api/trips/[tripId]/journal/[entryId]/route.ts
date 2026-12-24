// ============================================================
// DELETE /api/trips/[tripId]/journal/[entryId] — Delete a journal entry
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripOwnership, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'

export const DELETE = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; entryId: string } }
  ) => {
    await requireTripOwnership(request, params.tripId)

    const { count } = await prisma.journalEntry.deleteMany({
      where: { id: params.entryId, tripId: params.tripId },
    })
    if (count === 0) throw new ApiError(404, 'Journal entry not found.')

    return apiSuccess({ id: params.entryId })
  }
)
