// ============================================================
// PATCH  /api/trips/[tripId]/members/[memberId] — Change role (owner)
// DELETE /api/trips/[tripId]/members/[memberId] — Remove member (owner) or leave (self)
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
import { updateMemberRoleSchema } from '@/lib/validation/collaboration.schema'
import type { TripMemberInfo, TripMemberRole } from '@/types/collaboration'

export const PATCH = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; memberId: string } }
  ) => {
    await requireTripAccess(request, params.tripId, 'OWNER')

    const body = await request.json()
    const parsed = updateMemberRoleSchema.safeParse(body)
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.errors[0]?.message ?? 'Invalid role.')
    }

    const existing = await prisma.tripMember.findFirst({
      where: { id: params.memberId, tripId: params.tripId },
    })
    if (!existing) throw new ApiError(404, 'Trip member not found.')

    const updated = await prisma.tripMember.update({
      where: { id: params.memberId },
      data: { role: parsed.data.role },
      include: {
        user: {
          select: { id: true, email: true, fullName: true, avatarUrl: true },
        },
      },
    })

    const payload: TripMemberInfo = {
      id: updated.id,
      tripId: updated.tripId,
      userId: updated.userId,
      role: updated.role as TripMemberRole,
      joinedAt: updated.joinedAt.toISOString(),
      user: updated.user,
    }

    return apiSuccess(payload)
  }
)

export const DELETE = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; memberId: string } }
  ) => {
    const { userId, role } = await requireTripAccess(request, params.tripId, 'VIEWER')

    const member = await prisma.tripMember.findFirst({
      where: { id: params.memberId, tripId: params.tripId },
    })
    if (!member) throw new ApiError(404, 'Trip member not found.')

    // Owner can remove anyone; a member can only remove themselves (leave trip)
    if (role !== 'OWNER' && member.userId !== userId) {
      throw new ApiError(403, 'Only the trip owner can remove other members.')
    }

    await prisma.tripMember.delete({ where: { id: params.memberId } })
    return apiSuccess({ message: 'Member removed from trip.' })
  }
)
