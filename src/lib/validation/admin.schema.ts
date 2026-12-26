// ============================================================
// Validation for the admin API (lists, user actions, cities, activities).
// Every body schema is strict: an unknown field is an error, not ignored.
// ============================================================

import { z } from 'zod'
import { AUDIT_ACTIONS, type AuditAction } from '@/lib/admin/types'

export const ACTIVITY_CATEGORIES = ['SIGHTSEEING', 'FOOD', 'ADVENTURE', 'CULTURE', 'SHOPPING', 'WELLNESS', 'TRANSPORT', 'OTHER'] as const
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD'] as const
export const TRIP_STATUSES = ['DRAFT', 'PLANNED', 'ONGOING', 'COMPLETED', 'CANCELLED'] as const

// ─── Lists ───────────────────────────────────────────────────

const page = z.coerce.number().int().min(1).max(10_000).default(1)
const q = z.string().trim().max(100).optional()
const visibility = z.enum(['all', 'visible', 'hidden']).default('all')

export const userListSchema = z.object({
  q, page,
  filter: z.enum(['all', 'active', 'suspended', 'admins']).default('all'),
  sort: z.enum(['newest', 'oldest', 'name', 'trips']).default('newest'),
})

export const tripListSchema = z.object({
  q, page,
  status: z.enum(['all', ...TRIP_STATUSES]).default('all'),
  sort: z.enum(['newest', 'start', 'title']).default('newest'),
})

export const reviewListSchema = z.object({
  q, page, visibility,
  sort: z.enum(['newest', 'oldest', 'lowest', 'highest']).default('newest'),
})

export const cityListSchema = z.object({
  q, page, visibility,
  sort: z.enum(['name', 'newest']).default('name'),
})

export const activityListSchema = z.object({
  q, page, visibility,
  cityId: z.string().uuid().optional(),
  category: z.enum(ACTIVITY_CATEGORIES).optional(),
  sort: z.enum(['name', 'newest']).default('name'),
})

export const auditListSchema = z.object({
  q, page,
  action: z.enum(Object.keys(AUDIT_ACTIONS) as [AuditAction, ...AuditAction[]]).optional(),
})

export const overviewSchema = z.object({
  days: z.enum(['7', '30', '90']).default('30').transform((d) => Number(d) as 7 | 30 | 90),
})

// ─── Actions ─────────────────────────────────────────────────

export const userActionSchema = z.object({
  action: z.enum(['suspend', 'restore', 'make-admin', 'remove-admin']),
}).strict()

export const visibilityActionSchema = z.object({ hidden: z.boolean() }).strict()

// ─── Cities and activities ───────────────────────────────────

/** Optional text: '' and null both clear it. */
const text = (max: number) => z.string().trim().max(max).nullable().transform((v) => v || null)

const imageUrl = z
  .string().trim().max(2048).nullable()
  .transform((v) => v || null)
  .refine((v) => {
    if (v === null) return true
    try {
      return new URL(v).protocol === 'https:'
    } catch {
      return false
    }
  }, 'Must be a full https:// link')

const timezone = text(64).refine((v) => {
  if (v === null) return true
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: v })
    return true
  } catch {
    return false
  }
}, 'Must be a time zone name such as Asia/Tokyo')

export const cityBodySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  country: z.string().trim().min(1, 'Country is required').max(100),
  countryCode: z.string().trim().regex(/^[A-Za-z]{2}$/, 'Must be two letters, such as JP').transform((v) => v.toUpperCase()),
  description: text(2000).default(null),
  imageUrl: imageUrl.default(null),
  latitude: z.number().min(-90).max(90).nullable().default(null),
  longitude: z.number().min(-180).max(180).nullable().default(null),
  timezone: timezone.default(null),
}).strict().refine((c) => (c.latitude === null) === (c.longitude === null), {
  message: 'Enter both latitude and longitude, or neither',
  path: ['latitude'],
})

export const activityBodySchema = z.object({
  cityId: z.string().uuid('Choose a city'),
  name: z.string().trim().min(1, 'Name is required').max(200),
  description: text(2000).default(null),
  category: z.enum(ACTIVITY_CATEGORIES),
  durationMinutes: z.number().int().min(1).max(10_080).nullable().default(null),
  estimatedCost: z.number().min(0).max(1_000_000).multipleOf(0.01).nullable().default(null),
  currency: z.enum(CURRENCIES).default('USD'),
  imageUrl: imageUrl.default(null),
  address: text(300).default(null),
  rating: z.number().min(0).max(5).multipleOf(0.01).nullable().default(null),
}).strict()

export type CityBody = z.infer<typeof cityBodySchema>
export type ActivityBody = z.infer<typeof activityBodySchema>
