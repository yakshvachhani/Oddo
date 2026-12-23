// ============================================================
// GET    /api/saved-destinations/[cityId] — Check if city is saved
// DELETE /api/saved-destinations/[cityId] — Unsave a destination
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireAuth,
  withErrorHandler,
  apiSuccess,
} from '@/lib/auth/helpers'

export const GET = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { cityId: string } }
  ) => {
    const { userId } = await requireAuth(request)

    const saved = await prisma.savedDestination.findUnique({
      where: {
        userId_cityId: { userId, cityId: params.cityId },
      },
    })

    return apiSuccess({ isSaved: !!saved })
  }
)

export const DELETE = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { cityId: string } }
  ) => {
    const { userId } = await requireAuth(request)

    await prisma.savedDestination.deleteMany({
      where: { userId, cityId: params.cityId },
    })

    return apiSuccess({ message: 'Destination removed from saved list.' })
  }
)
