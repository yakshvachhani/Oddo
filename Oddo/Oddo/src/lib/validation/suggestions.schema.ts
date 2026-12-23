// ============================================================
// Feature 6: Suggestion Query Validation Schema (Zod)
// ============================================================

import { z } from 'zod'

const ACTIVITY_CATEGORIES = [
  'SIGHTSEEING',
  'FOOD',
  'ADVENTURE',
  'CULTURE',
  'SHOPPING',
  'WELLNESS',
  'TRANSPORT',
  'OTHER',
] as const

export const suggestionQuerySchema = z.object({
  category: z.enum(ACTIVITY_CATEGORIES).optional(),
  limit: z.coerce.number().int().min(1).max(20).default(6),
  includeOverBudget: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
})

export type SuggestionQueryInput = z.infer<typeof suggestionQuerySchema>
