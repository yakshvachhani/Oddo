// PATCH /api/admin/users/[userId] { action } — suspend, restore, make-admin or
// remove-admin. There is deliberately no delete and no "log in as user".

import { NextRequest } from 'next/server'
import { requireAdmin, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { countActiveAdmins, runAdminAction } from '@/lib/admin/actions'
import type { AuditAction } from '@/lib/admin/types'
import { parseBody } from '@/lib/validation/parseBody'
import { userActionSchema } from '@/lib/validation/admin.schema'

export const PATCH = withErrorHandler(
  async (request: NextRequest, { params }: { params: { userId: string } }) => {
    const { userId: actorId } = await requireAdmin(request)
    const { action } = await parseBody(request, userActionSchema)

    const result = await runAdminAction(actorId, async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: params.userId },
        select: { id: true, email: true, isAdmin: true, suspendedAt: true },
      })
      if (!target) throw new ApiError(404, 'User not found.')

      const takesAccessAway = action === 'suspend' || action === 'remove-admin'
      if (takesAccessAway && target.id === actorId) {
        throw new ApiError(409, action === 'suspend' ? "You can't suspend your own account." : "You can't remove your own admin access.")
      }
      // Can't happen while the rule above holds (you are an active admin yourself); kept as a backstop
      if (takesAccessAway && target.isAdmin && !target.suspendedAt && (await countActiveAdmins(tx)) <= 1) {
        throw new ApiError(409, "The last admin can't be removed.")
      }

      let data: { suspendedAt?: Date | null; isAdmin?: boolean }
      let logged: AuditAction
      if (action === 'suspend') {
        if (target.suspendedAt) throw new ApiError(409, 'This user is already suspended.')
        data = { suspendedAt: new Date() }
        logged = 'USER_SUSPENDED'
      } else if (action === 'restore') {
        if (!target.suspendedAt) throw new ApiError(409, 'This user is not suspended.')
        data = { suspendedAt: null }
        logged = 'USER_RESTORED'
      } else if (action === 'make-admin') {
        if (target.isAdmin) throw new ApiError(409, 'This user is already an admin.')
        if (target.suspendedAt) throw new ApiError(409, 'Restore this user before making them an admin.')
        data = { isAdmin: true }
        logged = 'ADMIN_GRANTED'
      } else {
        if (!target.isAdmin) throw new ApiError(409, 'This user is not an admin.')
        data = { isAdmin: false }
        logged = 'ADMIN_REMOVED'
      }

      const updated = await tx.user.update({
        where: { id: target.id }, data, select: { id: true, isAdmin: true, suspendedAt: true },
      })
      return {
        result: { ...updated, suspendedAt: updated.suspendedAt?.toISOString() ?? null },
        audit: { action: logged, targetType: 'USER', targetId: target.id, targetLabel: target.email },
      }
    })
    return apiSuccess(result)
  }
)
