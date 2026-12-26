// ============================================================
// Trip Validation Schemas (Zod)
// Owner: Yaksh
// ============================================================
// Import and use these on BOTH client (form validation) and
// server (Route Handler body validation).
// ============================================================

import { z } from 'zod'
import { ifUpdatedAtField } from '@/lib/trips/ifUpdatedAt'

const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD'] as const
const TRIP_STATUSES = ['DRAFT', 'PLANNED', 'ONGOING', 'COMPLETED', 'CANCELLED'] as const
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

export const createTripSchema = z
  .object({
    title: z
      .string()
      .min(1, 'Trip title is required')
      .max(100, 'Title must be 100 characters or fewer'),
    description: z
      .string()
      .max(500, 'Description must be 500 characters or fewer')
      .optional(),
    startDate: z
      .string()
      .max(10, 'Start date must be in YYYY-MM-DD format')
      .regex(DATE_REGEX, 'Start date must be in YYYY-MM-DD format'),
    endDate: z
      .string()
      .max(10, 'End date must be in YYYY-MM-DD format')
      .regex(DATE_REGEX, 'End date must be in YYYY-MM-DD format'),
    totalBudget: z
      .number()
      .positive('Budget must be a positive number')
      .max(10_000_000, 'Budget seems too large')
      .optional(),
    currency: z.enum(SUPPORTED_CURRENCIES).default('USD'),
    status: z.enum(TRIP_STATUSES).default('DRAFT'),
  })
  .refine(
    (data) => new Date(data.endDate) > new Date(data.startDate),
    {
      message: 'End date must be after start date',
      path: ['endDate'],
    }
  )
  .refine(
    (data) => {
      const start = new Date(data.startDate)
      const end = new Date(data.endDate)
      const diffDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
      return diffDays <= 365
    },
    {
      message: 'Trip duration cannot exceed 365 days',
      path: ['endDate'],
    }
  )

export const updateTripSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
  startDate: z.string().max(10).regex(DATE_REGEX).optional(),
  endDate: z.string().max(10).regex(DATE_REGEX).optional(),
  totalBudget: z.number().positive().max(10_000_000).optional().nullable(),
  currency: z.enum(SUPPORTED_CURRENCIES).optional(),
  status: z.enum(TRIP_STATUSES).optional(),
  coverImageUrl: z.string().max(2048, 'Cover image URL is too long').url().optional().nullable(),
  /** Set after the user confirmed that days holding activities may be removed */
  confirmRemoveDays: z.boolean().optional(),
  /** updated_at of the trip as the form last saw it; a mismatch is a 409 EDIT_CONFLICT */
  ifUpdatedAt: ifUpdatedAtField,
})

export type CreateTripInput = z.infer<typeof createTripSchema>
export type UpdateTripInput = z.infer<typeof updateTripSchema>
