// ============================================================
// Every admin change goes through runAdminAction: it re-checks the admin,
// makes the change and writes the audit entry in ONE transaction, so an action
// can't happen without its entry (or the other way round).
// Nothing in the app updates or deletes audit entries.
// ============================================================

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/auth/helpers'
import type { AuditAction, AuditTargetType } from '@/lib/admin/types'

type Tx = Prisma.TransactionClient

/** Any fixed number; it names the lock below. */
const ADMIN_LOCK = 727_001

/**
 * Admin changes run one at a time (released when the transaction ends).
 * Without this, two admins could demote each other at the same moment and
 * leave the site with none.
 */
export async function lockAdminChanges(tx: Tx) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${ADMIN_LOCK}::bigint)`
}

/** Admins who can actually sign in and act. */
export const countActiveAdmins = (tx: Tx) => tx.user.count({ where: { isAdmin: true, suspendedAt: null } })

export interface AuditEntry {
  action: AuditAction
  targetType: AuditTargetType
  targetId: string
  /** Readable name, copied so the entry still makes sense if the target is deleted */
  targetLabel: string
  details?: Prisma.InputJsonObject
}

export async function runAdminAction<T>(
  actorId: string,
  action: (tx: Tx) => Promise<{ result: T; audit: AuditEntry }>
): Promise<T> {
  return prisma.$transaction(
    async (tx) => {
      await lockAdminChanges(tx)
      // Checked again under the lock: another admin may have just removed this one
      const actor = await tx.user.findUnique({
        where: { id: actorId },
        select: { email: true, isAdmin: true, suspendedAt: true },
      })
      if (!actor?.isAdmin || actor.suspendedAt) throw new ApiError(403, 'Admin access required.')

      const { result, audit } = await action(tx)
      await tx.adminAuditLog.create({
        data: { actorId, actorEmail: actor.email, ...audit, targetLabel: audit.targetLabel.slice(0, 300) },
      })
      return result
    },
    { maxWait: 10_000, timeout: 15_000 }
  )
}
