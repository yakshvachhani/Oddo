// ============================================================
// Feature 7: Collaboration Validation Schemas (Zod)
// ============================================================

import { z } from 'zod'

export const INVITE_ROLES = ['EDITOR', 'VIEWER'] as const

export const createInviteSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  role: z.enum(INVITE_ROLES).default('EDITOR'),
})

export const updateMemberRoleSchema = z.object({
  role: z.enum(INVITE_ROLES),
})

export const inviteTokenParamSchema = z.object({
  token: z.string().min(16, 'Invalid invite token').max(128, 'Invalid invite token'),
})

export type CreateInviteInput = z.infer<typeof createInviteSchema>
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>
