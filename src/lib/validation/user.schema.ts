// ============================================================
// User / Auth Validation Schemas (Zod)
// Owner: Yaksh
// ============================================================

import { z } from 'zod'

const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD'] as const

export const signUpSchema = z.object({
  email: z.string().max(254, 'Email is too long').email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password is too long'),
  fullName: z
    .string()
    .min(1, 'Full name is required')
    .max(100, 'Name must be 100 characters or fewer'),
})

export const signInSchema = z.object({
  email: z.string().max(254, 'Email is too long').email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(256, 'Password is too long'),
})

export const updateProfileSchema = z.object({
  fullName: z.string().min(1).max(100).optional(),
  bio: z.string().max(300, 'Bio must be 300 characters or fewer').optional().nullable(),
  preferredCurrency: z.enum(SUPPORTED_CURRENCIES).optional(),
  avatarUrl: z.string().max(2048, 'Avatar URL is too long').url().optional().nullable(),
})

export const forgotPasswordSchema = z.object({
  email: z.string().max(254, 'Email is too long').email('Please enter a valid email address'),
})

export type SignUpInput = z.infer<typeof signUpSchema>
export type SignInInput = z.infer<typeof signInSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
