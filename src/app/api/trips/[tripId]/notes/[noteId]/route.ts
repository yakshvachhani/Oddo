// ============================================================
// PATCH  /api/trips/[tripId]/notes/[noteId] — Edit / pin a note
// DELETE /api/trips/[tripId]/notes/[noteId] — Delete a note
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripOwnership, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { updateNoteSchema } from '@/lib/validation/tripModules.schema'

type Params = { params: { tripId: string; noteId: string } }

export const PATCH = withErrorHandler(async (request: NextRequest, { params }: Params) => {
  const { userId } = await requireTripOwnership(request, params.tripId)
  const data = await parseBody(request, updateNoteSchema)

  const existing = await prisma.travelNote.findFirst({
    where: { id: params.noteId, tripId: params.tripId, userId },
  })
  if (!existing) throw new ApiError(404, 'Note not found.')

  const note = await prisma.travelNote.update({ where: { id: params.noteId }, data })

  return apiSuccess({ note })
})

export const DELETE = withErrorHandler(async (request: NextRequest, { params }: Params) => {
  const { userId } = await requireTripOwnership(request, params.tripId)

  const { count } = await prisma.travelNote.deleteMany({
    where: { id: params.noteId, tripId: params.tripId, userId },
  })
  if (count === 0) throw new ApiError(404, 'Note not found.')

  return apiSuccess({ id: params.noteId })
})
