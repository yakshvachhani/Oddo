// ============================================================
// DELETE /api/trips/[tripId]/journal/[entryId] — Delete a journal entry
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'

export const DELETE = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; entryId: string } }
  ) => {
    const { userId, role } = await requireTripAccess(request, params.tripId, 'edit')

    // Editors may delete their own entries; only the owner may delete anyone's
    const { count } = await prisma.journalEntry.deleteMany({
      where: {
        id: params.entryId,
        tripId: params.tripId,
        ...(role === 'OWNER' ? {} : { userId }),
      },
    })
    if (count === 0) throw new ApiError(404, 'Journal entry not found.')

    return apiSuccess({ id: params.entryId })
  }
)
