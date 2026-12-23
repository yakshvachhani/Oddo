// ============================================================
// GET /api/invites/[token] — Preview invite details
// Feature 7: Collaborative Trip Members
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { inviteTokenParamSchema } from '@/lib/validation/collaboration.schema'
import { buildInviteUrl } from '@/lib/utils/invite'
import type { TripInviteInfo, TripMemberRole } from '@/types/collaboration'

export const GET = withErrorHandler(
  async (_request: NextRequest, { params }: { params: { token: string } }) => {
    const parsed = inviteTokenParamSchema.safeParse({ token: params.token })
    if (!parsed.success) {
      throw new ApiError(404, 'Invalid or expired invite link.')
    }

    const invite = await prisma.tripInvite.findUnique({
      where: { token: parsed.data.token },
      include: {
        invitedBy: { select: { id: true, fullName: true, email: true } },
        trip: {
          select: {
            id: true,
            title: true,
            startDate: true,
            endDate: true,
            coverImageUrl: true,
          },
        },
      },
    })

    if (!invite || invite.status !== 'PENDING' || invite.expiresAt <= new Date()) {
      throw new ApiError(404, 'This invite link is invalid, already used, or has expired.')
    }

    const payload: TripInviteInfo = {
      id: invite.id,
      tripId: invite.tripId,
      email: invite.email,
      role: invite.role as Exclude<TripMemberRole, 'OWNER'>,
      status: invite.status as TripInviteInfo['status'],
      token: invite.token,
      inviteUrl: buildInviteUrl(invite.token),
      expiresAt: invite.expiresAt.toISOString(),
      createdAt: invite.createdAt.toISOString(),
      acceptedAt: null,
      invitedBy: invite.invitedBy,
      trip: {
        id: invite.trip.id,
        title: invite.trip.title,
        startDate: invite.trip.startDate.toISOString().split('T')[0],
        endDate: invite.trip.endDate.toISOString().split('T')[0],
        coverImageUrl: invite.trip.coverImageUrl,
      },
    }

    return apiSuccess(payload)
  }
)
