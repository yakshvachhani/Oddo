// ============================================================
// POST   /api/trips/[tripId]/share — Create/refresh share token
// DELETE /api/trips/[tripId]/share — Revoke share token
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import {
  withErrorHandler,
  apiSuccess,
} from '@/lib/auth/helpers'
import { generateShareToken, buildShareUrl } from '@/lib/utils/share'

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'owner')

    // BR-09: Deactivate any existing active tokens
    await prisma.tripShare.updateMany({
      where: { tripId: params.tripId, isActive: true },
      data: { isActive: false },
    })

    // Create a new active share token
    const shareToken = generateShareToken()
    const tripShare = await prisma.tripShare.create({
      data: {
        tripId: params.tripId,
        shareToken,
        isActive: true,
      },
    })

    return apiSuccess({
      id: tripShare.id,
      tripId: tripShare.tripId,
      shareToken: tripShare.shareToken,
      shareUrl: buildShareUrl(tripShare.shareToken),
      isActive: tripShare.isActive,
      createdAt: tripShare.createdAt.toISOString(),
      expiresAt: tripShare.expiresAt?.toISOString() ?? null,
    }, 201)
  }
)

export const DELETE = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'owner')

    await prisma.tripShare.updateMany({
      where: { tripId: params.tripId, isActive: true },
      data: { isActive: false },
    })

    return apiSuccess({ message: 'Share link revoked.' })
  }
)
