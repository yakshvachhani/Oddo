// ============================================================
// GET   /api/users/me — Get current user profile
// PATCH /api/users/me — Update current user profile
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireUser,
  withErrorHandler,
  apiSuccess,
} from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { updateProfileSchema } from '@/lib/validation/user.schema'
import type { UserProfile } from '@/types'

export const GET = withErrorHandler(async (request: NextRequest) => {
  const { user } = await requireUser(request)
  return apiSuccess(user)
})

export const PATCH = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireUser(request)

  const data = await parseBody(request, updateProfileSchema)

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
      ...(data.bio !== undefined ? { bio: data.bio } : {}),
      ...(data.preferredCurrency !== undefined
        ? { preferredCurrency: data.preferredCurrency }
        : {}),
      ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}),
    },
  })

  const profile: UserProfile = {
    id: updated.id,
    email: updated.email,
    fullName: updated.fullName,
    avatarUrl: updated.avatarUrl,
    bio: updated.bio,
    preferredCurrency: updated.preferredCurrency as UserProfile['preferredCurrency'],
    isAdmin: updated.isAdmin,
    createdAt: updated.createdAt.toISOString(),
  }

  return apiSuccess(profile)
})

export const DELETE = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireUser(request)

  // Delete user from Prisma (cascades to trips, saved destinations, etc.)
  await prisma.user.delete({
    where: { id: userId },
  })

  return apiSuccess({ message: 'Account deleted successfully.' })
})

