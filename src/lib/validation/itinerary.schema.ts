// ============================================================
// Itinerary Validation Schemas (Zod)
// Owner: Yaksh
// ============================================================

import { z } from 'zod'
import { ifUpdatedAtField } from '@/lib/trips/ifUpdatedAt'

const ACTIVITY_CATEGORIES = [
  'SIGHTSEEING', 'FOOD', 'ADVENTURE', 'CULTURE',
  'SHOPPING', 'WELLNESS', 'TRANSPORT', 'OTHER',
] as const

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/ // HH:MM 24-hour

const baseItineraryItemSchema = z.object({
  activityId: z.string().max(36).uuid().optional(),
  title: z
    .string()
    .min(1, 'Item title is required')
    .max(200, 'Title must be 200 characters or fewer'),
  description: z.string().max(500).optional(),
  category: z.enum(ACTIVITY_CATEGORIES).default('OTHER'),
  startTime: z
    .string()
    .max(5, 'Start time must be in HH:MM format (24-hour)')
    .regex(TIME_REGEX, 'Start time must be in HH:MM format (24-hour)')
    .optional(),
  endTime: z
    .string()
    .max(5, 'End time must be in HH:MM format (24-hour)')
    .regex(TIME_REGEX, 'End time must be in HH:MM format (24-hour)')
    .optional(),
  durationMinutes: z
    .number()
    .int()
    .positive()
    .max(1440, 'Duration cannot exceed 24 hours')
    .optional(),
  estimatedCost: z
    .number()
    .nonnegative('Cost cannot be negative')
    .max(1_000_000)
    .optional(),
  currency: z.string().length(3).default('USD'),
  sortOrder: z.number().int().nonnegative().default(0),
  notes: z.string().max(500).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  placeId: z.string().max(255).optional(),
})

export const createItineraryItemSchema = baseItineraryItemSchema.refine(
  (data) => {
    if (data.startTime && data.endTime) {
      return data.startTime < data.endTime
    }
    return true
  },
  {
    message: 'End time must be after start time',
    path: ['endTime'],
  }
)

export const updateItineraryItemSchema = baseItineraryItemSchema.partial().extend({ ifUpdatedAt: ifUpdatedAtField })

export const updateItineraryDaySchema = z.object({
  cityId: z.string().max(36).uuid().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  ifUpdatedAt: ifUpdatedAtField,
})

/** Bulk write of a generated plan; applied atomically by /itinerary/apply-plan. */
export const applyPlanSchema = z.object({
  mode: z.enum(['APPEND', 'REPLACE']),
  days: z
    .array(
      z.object({
        dayNumber: z.number().int().min(1),
        items: z.array(createItineraryItemSchema).max(12),
      })
    )
    .min(1)
    .max(31)
    .refine(
      (days) => new Set(days.map((d) => d.dayNumber)).size === days.length,
      'Each day may appear only once'
    ),
})

export type CreateItineraryItemInput = z.infer<typeof createItineraryItemSchema>
export type UpdateItineraryItemInput = z.infer<typeof updateItineraryItemSchema>
export type UpdateItineraryDayInput = z.infer<typeof updateItineraryDaySchema>
