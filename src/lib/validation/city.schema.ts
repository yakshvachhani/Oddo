// ============================================================
// City & Activity Validation Schemas (Zod)
// Owner: Yaksh
// ============================================================

import { z } from 'zod'

export const citySearchSchema = z.object({
  q: z.string().max(100).optional(),
  country: z.string().length(2).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().max(36).uuid().optional(),
})

export const activitySearchSchema = z.object({
  q: z.string().max(100).optional(),
  cityId: z.string().max(36).uuid().optional(),
  category: z
    .enum([
      'SIGHTSEEING', 'FOOD', 'ADVENTURE', 'CULTURE',
      'SHOPPING', 'WELLNESS', 'TRANSPORT', 'OTHER',
    ])
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().max(36).uuid().optional(),
})

export type CitySearchInput = z.infer<typeof citySearchSchema>
export type ActivitySearchInput = z.infer<typeof activitySearchSchema>
