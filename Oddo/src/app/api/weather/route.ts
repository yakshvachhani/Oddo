// ============================================================
// GET /api/weather?lat=&lon=&date=YYYY-MM-DD
// Feature 9: Weather forecast proxy with caching & fallback
// ============================================================

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { getDailyWeather } from '@/lib/weather/open-meteo'

const weatherQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
})

export const GET = withErrorHandler(async (request: NextRequest) => {
  const { searchParams } = new URL(request.url)
  const parsed = weatherQuerySchema.safeParse({
    lat: searchParams.get('lat'),
    lon: searchParams.get('lon'),
    date: searchParams.get('date'),
  })

  if (!parsed.success) {
    throw new ApiError(400, parsed.error.errors[0]?.message ?? 'Invalid weather query.')
  }

  const weather = await getDailyWeather(parsed.data.lat, parsed.data.lon, parsed.data.date)
  return apiSuccess(weather)
})
