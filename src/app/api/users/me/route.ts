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
  ApiError,
} from '@/lib/auth/helpers'
import { updateProfileSchema } from '@/lib/validation/user.schema'
import type { UserProfile } from '@/types'

export const GET = withErrorHandler(async (request: NextRequest) => {
  const { user } = await requireUser(request)
  return apiSuccess(user)
})

export const PATCH = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireUser(request)

  const body = await request.json()
  const result = updateProfileSchema.safeParse(body)
  if (!result.success) {
    throw new ApiError(400, result.error.errors[0]?.message ?? 'Invalid input')
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(result.data.fullName !== undefined ? { fullName: result.data.fullName } : {}),
      ...(result.data.bio !== undefined ? { bio: result.data.bio } : {}),
      ...(result.data.preferredCurrency !== undefined
        ? { preferredCurrency: result.data.preferredCurrency }
        : {}),
      ...(result.data.avatarUrl !== undefined ? { avatarUrl: result.data.avatarUrl } : {}),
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

