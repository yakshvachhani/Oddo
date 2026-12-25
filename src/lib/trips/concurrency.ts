// ============================================================
// "Someone else changed this while you were editing" (optimistic concurrency).
// Edit forms send `ifUpdatedAt`: the updated_at of the record as they last saw
// it. If the record has changed since, the save is refused with 409 and the
// X-Error-Code EDIT_CONFLICT, nothing is overwritten, and the form keeps the
// user's text so they can choose to overwrite or discard.
// Leaving `ifUpdatedAt` out keeps the old behaviour (last write wins).
// ============================================================

import { ApiError } from '@/lib/auth/helpers'

export const EDIT_CONFLICT = 'EDIT_CONFLICT'

export const EDIT_CONFLICT_MESSAGE =
  'Someone else changed this while you were editing. Your changes have not been saved and your text is still here. ' +
  'Choose "Overwrite with mine" to replace their version, or reload to see theirs.'

export { ifUpdatedAtField } from '@/lib/trips/ifUpdatedAt'

export function editConflict(): ApiError {
  return new ApiError(409, EDIT_CONFLICT_MESSAGE, { 'X-Error-Code': EDIT_CONFLICT })
}

/** Prisma `where` fragment: matches only if the row still has the version the user saw. */
export function versionGuard(ifUpdatedAt: string | undefined): { updatedAt?: Date } {
  return ifUpdatedAt ? { updatedAt: new Date(ifUpdatedAt) } : {}
}
