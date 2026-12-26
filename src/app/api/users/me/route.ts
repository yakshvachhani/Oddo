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
import { parseBody } from '@/lib/validation/parseBody'
import { lockAdminChanges, countActiveAdmins } from '@/lib/admin/actions'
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

  await prisma.$transaction(async (tx) => {
    // The site must never be left without an admin
    await lockAdminChanges(tx)
    const me = await tx.user.findUnique({ where: { id: userId }, select: { isAdmin: true } })
    if (me?.isAdmin && (await countActiveAdmins(tx)) <= 1) {
      throw new ApiError(409, 'You are the only admin. Make someone else an admin before deleting your account.')
    }
    // Delete user from Prisma (cascades to trips, saved destinations, etc.)
    await tx.user.delete({ where: { id: userId } })
  }, { maxWait: 10_000, timeout: 15_000 })

  return apiSuccess({ message: 'Account deleted successfully.' })
})

