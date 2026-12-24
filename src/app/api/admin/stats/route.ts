// ============================================================
// GET /api/admin/stats — read-only dashboard numbers. Admins only.
// Checked here on the server (401 signed out, 403 not admin), not just in middleware.
// ============================================================

import { NextRequest } from 'next/server'
import { requireAdmin, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { getAdminStats } from '@/lib/admin/stats'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAdmin(request)
  return apiSuccess(await getAdminStats())
})
