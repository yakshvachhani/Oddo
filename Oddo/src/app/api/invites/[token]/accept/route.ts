// ============================================================
// POST /api/invites/[token]/accept — Accept trip collaboration invite
// Feature 7: Collaborative Trip Members
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireUser,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { inviteTokenParamSchema } from '@/lib/validation/collaboration.schema'

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { token: string } }) => {
    const { userId, user } = await requireUser(request)

    const parsed = inviteTokenParamSchema.safeParse({ token: params.token })
    if (!parsed.success) {
      throw new ApiError(404, 'Invalid invite link.')
    }

    const invite = await prisma.tripInvite.findUnique({
      where: { token: parsed.data.token },
      include: { trip: { select: { id: true, userId: true } } },
    })

    if (!invite || invite.status !== 'PENDING') {
      throw new ApiError(404, 'This invite is no longer valid.')
    }

    if (invite.expiresAt <= new Date()) {
      throw new ApiError(410, 'This invite has expired.')
    }

    // Ensure the accepting account matches the invited email
    if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
      throw new ApiError(
        403,
        `This invite was sent to ${invite.email}. Please sign in with that account to accept.`
      )
    }

    if (invite.trip.userId === userId) {
      await prisma.tripInvite.update({
        where: { id: invite.id },
        data: { status: 'ACCEPTED', acceptedAt: new Date() },
      })
      return apiSuccess({ tripId: invite.tripId, role: 'OWNER' })
    }

    await prisma.$transaction(async (tx) => {
      await tx.tripMember.upsert({
        where: {
          tripId_userId: {
            tripId: invite.tripId,
            userId,
          },
        },
        update: { role: invite.role },
        create: {
          tripId: invite.tripId,
          userId,
          role: invite.role,
        },
      })

      await tx.tripInvite.update({
        where: { id: invite.id },
        data: { status: 'ACCEPTED', acceptedAt: new Date() },
      })
    })

    return apiSuccess({ tripId: invite.tripId, role: invite.role }, 200)
  }
)
