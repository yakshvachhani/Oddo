// GET /api/admin/system — is everything set up? Yes/no only, never a key's value.

import { NextRequest } from 'next/server'
import { requireAdmin, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { getAdminSystem } from '@/lib/admin/system'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAdmin(request)
  return apiSuccess(await getAdminSystem())
})
