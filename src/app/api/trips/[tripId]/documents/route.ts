// ============================================================
// GET  /api/trips/[tripId]/documents — List the caller's travel documents
// POST /api/trips/[tripId]/documents — Add a document (link to a stored file)
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { documentSchema } from '@/lib/validation/tripModules.schema'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { userId } = await requireTripAccess(request, params.tripId, 'view')

    const documents = await prisma.travelDocument.findMany({
      where: { tripId: params.tripId, userId },
      orderBy: { createdAt: 'desc' },
    })

    return apiSuccess({ documents })
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { userId } = await requireTripAccess(request, params.tripId, 'view')
    const data = await parseBody(request, documentSchema)

    const document = await prisma.travelDocument.create({
      data: { tripId: params.tripId, userId, ...data },
    })

    return apiSuccess({ document }, 201)
  }
)
