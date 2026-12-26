// GET /api/admin/stats?days=7|30|90 — numbers for the overview. Admins only
// (401 signed out, 403 not admin), like every route under /api/admin.

import { NextRequest } from 'next/server'
import { requireAdmin, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { getAdminOverview } from '@/lib/admin/stats'
import { parseQuery } from '@/lib/admin/http'
import { overviewSchema } from '@/lib/validation/admin.schema'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAdmin(request)
  const { days } = parseQuery(request, overviewSchema)
  return apiSuccess(await getAdminOverview(days))
})
