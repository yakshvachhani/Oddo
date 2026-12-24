// ============================================================
// DELETE /api/trips/[tripId]/documents/[documentId] — Remove a document
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'

export const DELETE = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; documentId: string } }
  ) => {
    const { userId } = await requireTripAccess(request, params.tripId, 'view')

    const { count } = await prisma.travelDocument.deleteMany({
      where: { id: params.documentId, tripId: params.tripId, userId },
    })
    if (count === 0) throw new ApiError(404, 'Document not found.')

    return apiSuccess({ id: params.documentId })
  }
)
