// ============================================================
// Budget Validation Schemas (Zod)
// Owner: Yaksh
// ============================================================

import { z } from 'zod'

const BUDGET_CATEGORIES = [
  'ACCOMMODATION', 'TRANSPORT', 'FOOD', 'ACTIVITY', 'SHOPPING', 'OTHER',
] as const

export const createBudgetItemSchema = z.object({
  category: z.enum(BUDGET_CATEGORIES),
  label: z
    .string()
    .min(1, 'Label is required')
    .max(200, 'Label must be 200 characters or fewer'),
  amount: z
    .number()
    .positive('Amount must be greater than 0')
    .max(1_000_000, 'Amount seems too large'),
  currency: z.string().length(3).default('USD'),
  isPaid: z.boolean().default(false),
})

export const updateBudgetItemSchema = z.object({
  category: z.enum(BUDGET_CATEGORIES).optional(),
  label: z.string().min(1).max(200).optional(),
  amount: z.number().positive().max(1_000_000).optional(),
  currency: z.string().length(3).optional(),
  isPaid: z.boolean().optional(),
  paidAt: z.string().max(64).datetime().optional().nullable(),
})

export type CreateBudgetItemInput = z.infer<typeof createBudgetItemSchema>
export type UpdateBudgetItemInput = z.infer<typeof updateBudgetItemSchema>
