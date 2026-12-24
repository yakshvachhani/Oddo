// ============================================================
// GET  /api/trips/[tripId]/notes — List the caller's notes for a trip
// POST /api/trips/[tripId]/notes — Create a note on a trip
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { noteSchema } from '@/lib/validation/tripModules.schema'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { userId } = await requireTripAccess(request, params.tripId, 'view')

    const notes = await prisma.travelNote.findMany({
      where: { tripId: params.tripId, userId },
      orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
    })

    return apiSuccess({ notes })
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { userId } = await requireTripAccess(request, params.tripId, 'view')
    const data = await parseBody(request, noteSchema)

    const note = await prisma.travelNote.create({
      data: { tripId: params.tripId, userId, ...data },
    })

    return apiSuccess({ note }, 201)
  }
)
