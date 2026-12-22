// ============================================================
// DELETE /api/trips/[tripId]/invites/[inviteId] — Revoke invite (owner only)
// Feature 7: Collaborative Trip Members
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireTripAccess,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'

export const DELETE = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; inviteId: string } }
  ) => {
    await requireTripAccess(request, params.tripId, 'OWNER')

    const invite = await prisma.tripInvite.findFirst({
      where: { id: params.inviteId, tripId: params.tripId },
    })
    if (!invite) throw new ApiError(404, 'Invite not found.')

    await prisma.tripInvite.update({
      where: { id: params.inviteId },
      data: { status: 'REVOKED' },
    })

    return apiSuccess({ message: 'Invite revoked.' })
  }
)
