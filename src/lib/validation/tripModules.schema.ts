// ============================================================
// Validation Schemas — Trip modules (bookings, documents, notes,
// packing, journal, members, group expenses, places, AI planner)
// ============================================================

import { z } from 'zod'
import { ifUpdatedAtField } from '@/lib/trips/ifUpdatedAt'

/** http(s) URLs only — these render as links/images, so reject javascript: and friends. */
const httpUrl = (message = 'Must be a valid http(s) URL') =>
  z
    .string()
    .max(2048, 'URL must be 2048 characters or fewer')
    .url(message)
    .refine((value) => /^https?:\/\//i.test(value), message)

// ─── Bookings ────────────────────────────────────────────────
export const BOOKING_TYPES = ['HOTEL', 'FLIGHT', 'CAR_RENTAL', 'TRAIN', 'ACTIVITY', 'OTHER'] as const

export const bookingSchema = z.object({
  type: z.enum(BOOKING_TYPES),
  title: z.string().min(1).max(200),
  provider: z.string().max(200).optional(),
  confirmationNumber: z.string().max(100).optional(),
  startDateTime: z.string().min(1).max(64),
  endDateTime: z.string().max(64).optional(),
  location: z.string().max(300).optional(),
  notes: z.string().max(2000).optional(),
})

export const updateBookingSchema = bookingSchema.partial().extend({ ifUpdatedAt: ifUpdatedAtField })

// ─── Travel documents ────────────────────────────────────────
export const DOCUMENT_CATEGORIES = ['PASSPORT', 'VISA', 'TICKET', 'INSURANCE', 'EMERGENCY', 'OTHER'] as const

export const documentSchema = z.object({
  category: z.enum(DOCUMENT_CATEGORIES).default('OTHER'),
  title: z.string().min(1).max(200),
  fileUrl: httpUrl('File link must be a valid http(s) URL'),
  expiryDate: z.string().max(20).optional(),
})

// ─── Notes ───────────────────────────────────────────────────
export const noteSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(10_000),
  folder: z.string().max(100).optional().default('General'),
  isPinned: z.boolean().optional().default(false),
})

export const updateNoteSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  content: z.string().min(1).max(10_000).optional(),
  folder: z.string().max(100).optional(),
  isPinned: z.boolean().optional(),
  ifUpdatedAt: ifUpdatedAtField,
})

// ─── Packing ─────────────────────────────────────────────────
export const PACKING_CATEGORIES = ['CLOTHING', 'ELECTRONICS', 'DOCUMENTS', 'TOILETRIES', 'OTHER'] as const

export const packingItemSchema = z.object({
  name: z.string().min(1).max(150),
  category: z.enum(PACKING_CATEGORIES).optional().default('OTHER'),
  quantity: z.number().int().min(1).max(99).optional().default(1),
})

/** POST accepts a single item, or `{ items: [...] }` to apply a template in one call. */
export const createPackingSchema = z.union([
  z.object({ items: z.array(packingItemSchema).min(1).max(250) }),
  packingItemSchema,
])

export const updatePackingItemSchema = z.object({
  name: z.string().min(1).max(150).optional(),
  category: z.enum(PACKING_CATEGORIES).optional(),
  quantity: z.number().int().min(1).max(99).optional(),
  isPacked: z.boolean().optional(),
})

// ─── Journal ─────────────────────────────────────────────────
export const journalEntrySchema = z.object({
  dayNumber: z.number().int().min(1).max(366),
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(10_000),
  location: z.string().max(300).optional(),
  photoUrls: z.array(httpUrl()).max(10).optional().default([]),
})

// ─── Members ─────────────────────────────────────────────────
export const MEMBER_ROLES = ['EDITOR', 'VIEWER'] as const

export const memberSchema = z.object({
  email: z.string().max(254).email().transform((e) => e.toLowerCase()),
  name: z.string().max(100).optional(),
  role: z.enum(MEMBER_ROLES).default('VIEWER'),
})

export const updateMemberSchema = z.object({
  name: z.string().max(100).optional(),
  role: z.enum(MEMBER_ROLES).optional(),
})

// ─── Group expenses ──────────────────────────────────────────
export const BUDGET_CATEGORIES = ['ACCOMMODATION', 'TRANSPORT', 'FOOD', 'ACTIVITY', 'SHOPPING', 'OTHER'] as const
export const SPLIT_TYPES = ['equal', 'unequal', 'percentage'] as const

export const groupExpenseSchema = z.object({
  label: z.string().min(1).max(200),
  category: z.enum(BUDGET_CATEGORIES),
  /** Amount in the trip currency */
  amount: z.number().positive().max(1_000_000),
  paidByEmail: z.string().max(254).email(),
  splitType: z.enum(SPLIT_TYPES).default('equal'),
  /** Members sharing the cost */
  participantEmails: z.array(z.string().max(254).email()).min(1).max(50),
  /** Per-member amount (unequal) or percentage (percentage), keyed by email */
  customValues: z
    .record(z.string().max(254), z.number().nonnegative().max(1_000_000))
    .refine((val) => Object.keys(val).length <= 50, 'Too many custom split entries')
    .optional(),
  isPaid: z.boolean().default(true),
})

export const updateSplitSchema = z.object({ isSettled: z.boolean() })

// ─── Places ──────────────────────────────────────────────────
export const reviewSchema = z.object({
  placeName: z.string().trim().min(1, 'Place name is required.').max(200),
  rating: z.number().int().min(1).max(5, 'Rating must be between 1 and 5.'),
  comment: z.string().trim().min(1, 'Review comment is required.').max(2000),
  photoUrl: httpUrl().optional().nullable(),
})

// ─── AI planner ──────────────────────────────────────────────
export const aiPlannerRequestSchema = z.object({
  destinations: z.array(z.string().trim().min(1).max(100)).min(1, 'Please enter at least one destination.').max(5),
  durationDays: z.number().int().min(1).max(14, 'Trip duration must be between 1 and 14 days.'),
  budgetTier: z.enum(['BUDGET', 'MODERATE', 'LUXURY']),
  travelStyle: z.enum(['RELAXED', 'CULTURAL', 'ADVENTURE', 'FOODIE']),
  groupType: z.enum(['SOLO', 'COUPLE', 'FAMILY', 'FRIENDS']),
  currency: z.string().length(3).optional(),
  /** When planning for an existing trip: caller must be its owner or an editor */
  tripId: z.string().max(36).uuid().optional(),
  /** Free-form extra wishes ("vegetarian", "avoid museums"...) */
  notes: z.string().max(1000).optional(),
})

const PLACE_CATEGORIES = ['HOTEL', 'RESTAURANT', 'ATTRACTION', 'TRANSIT', 'SHOPPING', 'NATURE', 'OTHER'] as const
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/

/** Shape we require back from the LLM before trusting it. */
export const aiPlanSchema = z.object({
  title: z.string().min(1).max(200),
  summary: z.string().max(2000),
  days: z
    .array(
      z.object({
        dayNumber: z.number().int().min(1),
        cityLabel: z.string().max(100),
        theme: z.string().max(200),
        activities: z
          .array(
            z.object({
              slot: z.enum(['MORNING', 'AFTERNOON', 'EVENING']),
              title: z.string().min(1).max(200),
              description: z.string().max(500),
              category: z.enum(PLACE_CATEGORIES).catch('OTHER'),
              startTime: z.string().max(5).regex(HHMM),
              endTime: z.string().max(5).regex(HHMM),
              durationMinutes: z.number().int().positive().max(1440),
              estimatedCostUsd: z.number().nonnegative().max(100_000),
              latitude: z.number().min(-90).max(90).optional(),
              longitude: z.number().min(-180).max(180).optional(),
              address: z.string().max(300).optional(),
            })
          )
          .max(6),
      })
    )
    .min(1)
    .max(31),
})
