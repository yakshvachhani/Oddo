// ============================================================
// GET /api/cities/[cityId] — City detail
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { cityId: string } }) => {
    await requireAuth(request)

    const city = await prisma.city.findFirst({ where: { id: params.cityId, hiddenAt: null } })
    if (!city) throw new ApiError(404, 'City not found.')

    return apiSuccess({
      id: city.id, name: city.name, country: city.country,
      countryCode: city.countryCode, description: city.description,
      imageUrl: city.imageUrl,
      latitude: city.latitude?.toString() ?? null,
      longitude: city.longitude?.toString() ?? null,
      timezone: city.timezone,
    })
  }
)
