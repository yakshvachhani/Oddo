// GET /api/admin/audit — the audit log, newest first. Read-only: there is
// deliberately no way to change or delete an entry.

import { NextRequest } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAdmin, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { like, pageArgs, pageOf, parseQuery } from '@/lib/admin/http'
import type { AdminAuditRow } from '@/lib/admin/types'
import { auditListSchema } from '@/lib/validation/admin.schema'

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAdmin(request)
  const { q, page, action } = parseQuery(request, auditListSchema)
  const where: Prisma.AdminAuditLogWhereInput = {
    ...(q ? { OR: [{ actorEmail: like(q) }, { targetLabel: like(q) }] } : {}),
    ...(action ? { action } : {}),
  }
  const [rows, total] = await Promise.all([
    prisma.adminAuditLog.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], ...pageArgs(page) }),
    prisma.adminAuditLog.count({ where }),
  ])
  return apiSuccess(pageOf<AdminAuditRow>(rows.map((r) => ({
    id: r.id,
    actorEmail: r.actorEmail,
    action: r.action,
    targetType: r.targetType,
    targetLabel: r.targetLabel,
    details: r.details as Record<string, unknown> | null,
    createdAt: r.createdAt.toISOString(),
  })), total, page))
})
