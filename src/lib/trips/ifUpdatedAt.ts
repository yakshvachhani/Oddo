// Browser-safe piece of the edit-conflict check (no server imports), so
// validation schemas that client pages also import can use it.
import { z } from 'zod'

/** Add to any update schema. Must be an ISO timestamp exactly as the API returned it. */
export const ifUpdatedAtField = z
  .string()
  .max(64, 'ifUpdatedAt must be an ISO timestamp')
  .datetime({ message: 'ifUpdatedAt must be an ISO timestamp' })
  .optional()
