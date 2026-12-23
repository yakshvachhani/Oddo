// ============================================================
// GET  /api/trips/[tripId]/members — List owner, members & pending invites
// POST /api/trips/[tripId]/members — Invite a collaborator by email (owner only)
// Feature 7: Collaborative Trip Members
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireTripAccess,
  requireUser,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { createInviteSchema } from '@/lib/validation/collaboration.schema'
import {
  generateInviteToken,
  buildInviteUrl,
  getInviteExpiryDate,
} from '@/lib/utils/invite'
import type {
  TripCollaborationSummary,
  TripInviteInfo,
  TripMemberInfo,
  TripMemberRole,
} from '@/types/collaboration'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { role: currentUserRole } = await requireTripAccess(request, params.tripId, 'VIEWER')

    const trip = await prisma.trip.findUnique({
      where: { id: params.tripId },
      include: {
        user: {
          select: { id: true, email: true, fullName: true, avatarUrl: true },
        },
        members: {
          orderBy: { joinedAt: 'asc' },
          include: {
            user: {
              select: { id: true, email: true, fullName: true, avatarUrl: true },
            },
          },
        },
        invites: {
          where: { status: 'PENDING' },
          orderBy: { createdAt: 'desc' },
          include: {
            invitedBy: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
      },
    })

    if (!trip) throw new ApiError(404, 'Trip not found.')

    const members: TripMemberInfo[] = trip.members.map((m) => ({
      id: m.id,
      tripId: m.tripId,
      userId: m.userId,
      role: m.role as TripMemberRole,
      joinedAt: m.joinedAt.toISOString(),
      user: m.user,
    }))

    const pendingInvites: TripInviteInfo[] = trip.invites
      .filter((inv) => inv.expiresAt > new Date())
      .map((inv) => ({
        id: inv.id,
        tripId: inv.tripId,
        email: inv.email,
        role: inv.role as Exclude<TripMemberRole, 'OWNER'>,
        status: inv.status as TripInviteInfo['status'],
        token: currentUserRole === 'OWNER' ? inv.token : '',
        inviteUrl: currentUserRole === 'OWNER' ? buildInviteUrl(inv.token) : '',
        expiresAt: inv.expiresAt.toISOString(),
        createdAt: inv.createdAt.toISOString(),
        acceptedAt: inv.acceptedAt?.toISOString() ?? null,
        invitedBy: inv.invitedBy,
      }))

    const summary: TripCollaborationSummary = {
      tripId: trip.id,
      owner: trip.user,
      members,
      pendingInvites,
      currentUserRole,
    }

    return apiSuccess(summary)
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'OWNER')
    const { userId, user } = await requireUser(request)

    const body = await request.json()
    const parsed = createInviteSchema.safeParse(body)
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.errors[0]?.message ?? 'Invalid invite input.')
    }

    const { email, role } = parsed.data

    if (email === user.email.toLowerCase()) {
      throw new ApiError(400, 'You are already the owner of this trip.')
    }

    // Prevent inviting an already-joined member
    const existingMember = await prisma.tripMember.findFirst({
      where: {
        tripId: params.tripId,
        user: { email: { equals: email, mode: 'insensitive' } },
      },
    })
    if (existingMember) {
      throw new ApiError(409, 'This user is already a member of the trip.')
    }

    // Revoke any old pending invite for the same trip+email so only one active invite exists
    await prisma.tripInvite.updateMany({
      where: {
        tripId: params.tripId,
        email: { equals: email, mode: 'insensitive' },
        status: 'PENDING',
      },
      data: { status: 'REVOKED' },
    })

    const invite = await prisma.tripInvite.create({
      data: {
        tripId: params.tripId,
        email,
        invitedById: userId,
        token: generateInviteToken(),
        role,
        status: 'PENDING',
        expiresAt: getInviteExpiryDate(),
      },
      include: {
        invitedBy: {
          select: { id: true, fullName: true, email: true },
        },
      },
    })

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
    }

    return apiSuccess(payload, 201)
  }
)
