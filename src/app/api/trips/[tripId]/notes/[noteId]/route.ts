// ============================================================
// PATCH  /api/trips/[tripId]/notes/[noteId] — Edit / pin a note
// DELETE /api/trips/[tripId]/notes/[noteId] — Delete a note
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { updateNoteSchema } from '@/lib/validation/tripModules.schema'
import { editConflict, versionGuard } from '@/lib/trips/concurrency'

type Params = { params: { tripId: string; noteId: string } }

export const PATCH = withErrorHandler(async (request: NextRequest, { params }: Params) => {
  const { userId } = await requireTripAccess(request, params.tripId, 'view')
  const { ifUpdatedAt, ...data } = await parseBody(request, updateNoteSchema)

  const existing = await prisma.travelNote.findFirst({
    where: { id: params.noteId, tripId: params.tripId, userId },
  })
  if (!existing) throw new ApiError(404, 'Note not found.')

  const { count } = await prisma.travelNote.updateMany({
    where: { id: params.noteId, ...versionGuard(ifUpdatedAt) },
    data,
  })
  if (count === 0) throw editConflict()
  const note = await prisma.travelNote.findUniqueOrThrow({ where: { id: params.noteId } })

  return apiSuccess({ note })
})

export const DELETE = withErrorHandler(async (request: NextRequest, { params }: Params) => {
  const { userId } = await requireTripAccess(request, params.tripId, 'view')

  const { count } = await prisma.travelNote.deleteMany({
    where: { id: params.noteId, tripId: params.tripId, userId },
  })
  if (count === 0) throw new ApiError(404, 'Note not found.')

  return apiSuccess({ id: params.noteId })
})
