// ============================================================
// GET  /api/saved-destinations — List user's saved destinations
// POST /api/saved-destinations — Bookmark a city
// Owner: Yaksh
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireAuth,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { z } from 'zod'
import type { SavedDestination, City } from '@/types'

const saveDestinationSchema = z.object({
  cityId: z.string().max(36).uuid('Valid city ID is required'),
})

function serializeCity(city: {
  id: string
  name: string
  country: string
  countryCode: string
  description: string | null
  imageUrl: string | null
  latitude: object | null
  longitude: object | null
  timezone: string | null
}): City {
  return {
    id: city.id,
    name: city.name,
    country: city.country,
    countryCode: city.countryCode,
    description: city.description,
    imageUrl: city.imageUrl,
    latitude: city.latitude?.toString() ?? null,
    longitude: city.longitude?.toString() ?? null,
    timezone: city.timezone,
  }
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAuth(request)

  const saved = await prisma.savedDestination.findMany({
    where: { userId, city: { is: { hiddenAt: null } } }, // comes back if the city is shown again
    include: { city: true },
    orderBy: { createdAt: 'desc' },
  })

  const serialized: SavedDestination[] = saved.map((s) => ({
    id: s.id,
    userId: s.userId,
    cityId: s.cityId,
    city: serializeCity(s.city),
    createdAt: s.createdAt.toISOString(),
  }))

  return apiSuccess({ savedDestinations: serialized, total: serialized.length })
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAuth(request)

  const { cityId } = await parseBody(request, saveDestinationSchema)

  const city = await prisma.city.findFirst({
    where: { id: cityId, hiddenAt: null },
  })
  if (!city) {
    throw new ApiError(404, 'City not found')
  }

  const saved = await prisma.savedDestination.upsert({
    where: {
      userId_cityId: { userId, cityId },
    },
    update: {},
    create: {
      userId,
      cityId,
    },
    include: { city: true },
  })

  const serialized: SavedDestination = {
    id: saved.id,
    userId: saved.userId,
    cityId: saved.cityId,
    city: serializeCity(saved.city),
    createdAt: saved.createdAt.toISOString(),
  }

  return apiSuccess(serialized, 201)
})
