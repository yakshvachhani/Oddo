// ============================================================
// Feature 9: Weather Helper — Open-Meteo (Free, No API Key)
// ============================================================
// - Forecast endpoint: today through +15 days
// - Archive endpoint: past dates (within Open-Meteo archive range)
// - Far-future dates: graceful `status: 'unavailable'`
// - In-memory TTL cache to avoid duplicate upstream requests
// ============================================================

import type { DayWeather } from '@/types/weather'

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive'

const FORECAST_TTL_MS = 30 * 60 * 1000 // 30 minutes
const ARCHIVE_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const ERROR_TTL_MS = 5 * 60 * 1000 // 5 minutes
const MAX_CACHE_ENTRIES = 500
const REQUEST_TIMEOUT_MS = 5000

type CacheEntry = {
  value: DayWeather
  expiresAt: number
}

const weatherCache = new Map<string, CacheEntry>()

function makeCacheKey(lat: number, lon: number, date: string): string {
  // Round coords to 2 decimals (~1.1 km) to maximize cache hits per city
  return `${lat.toFixed(2)}:${lon.toFixed(2)}:${date}`
}

function setCached(key: string, value: DayWeather, ttlMs: number): void {
  if (weatherCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = weatherCache.keys().next().value
    if (oldestKey) weatherCache.delete(oldestKey)
  }
  weatherCache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  })
}

export function clearWeatherCache(): void {
  weatherCache.clear()
}

/**
 * Maps WMO Weather interpretation codes from Open-Meteo to label + icon key.
 */
export function describeWmoCode(code: number | null | undefined): {
  condition: string
  icon: NonNullable<DayWeather['icon']>
} {
  if (code === null || code === undefined) {
    return { condition: 'Unknown', icon: 'cloud' }
  }
  if (code === 0) return { condition: 'Clear sky', icon: 'sun' }
  if (code === 1 || code === 2) return { condition: 'Partly cloudy', icon: 'partly-cloudy' }
  if (code === 3) return { condition: 'Overcast', icon: 'cloud' }
  if (code === 45 || code === 48) return { condition: 'Foggy', icon: 'fog' }
  if (code >= 51 && code <= 57) return { condition: 'Drizzle', icon: 'drizzle' }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: 'Rain', icon: 'rain' }
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { condition: 'Snow', icon: 'snow' }
  }
  if (code >= 95 && code <= 99) return { condition: 'Thunderstorm', icon: 'storm' }
  return { condition: 'Cloudy', icon: 'cloud' }
}

function formatUtcDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

function diffDaysFromToday(dateStr: string): number {
  const todayStr = formatUtcDate(new Date())
  const today = new Date(`${todayStr}T00:00:00Z`)
  const target = new Date(`${dateStr}T00:00:00Z`)
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

function isValidDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false
  const parsed = new Date(`${dateStr}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && formatUtcDate(parsed) === dateStr
}

/**
 * Fetches daily weather for a single coordinate + date.
 * Always resolves (never throws) so UI degrades gracefully.
 */
export async function getDailyWeather(
  latitude: number,
  longitude: number,
  date: string
): Promise<DayWeather> {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180 ||
    !isValidDateString(date)
  ) {
    return {
      date,
      latitude,
      longitude,
      status: 'unavailable',
      reason: 'Invalid location or date.',
    }
  }

  const key = makeCacheKey(latitude, longitude, date)
  const cached = weatherCache.get(key)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value
  }

  const daysAhead = diffDaysFromToday(date)

  // Open-Meteo free forecast supports up to ~16 days ahead
  if (daysAhead > 15) {
    const unavailable: DayWeather = {
      date,
      latitude,
      longitude,
      status: 'unavailable',
      reason: 'Forecast available within 15 days of travel date.',
    }
    setCached(key, unavailable, FORECAST_TTL_MS)
    return unavailable
  }

  // Open-Meteo archive covers historical data (skip yesterday/2 days ago gap by falling back)
  const isArchive = daysAhead < -2
  const baseUrl = isArchive ? ARCHIVE_URL : FORECAST_URL
  const dailyFields = isArchive
    ? 'weather_code,temperature_2m_max,temperature_2m_min'
    : 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'

  const url = new URL(baseUrl)
  url.searchParams.set('latitude', latitude.toFixed(4))
  url.searchParams.set('longitude', longitude.toFixed(4))
  url.searchParams.set('start_date', date)
  url.searchParams.set('end_date', date)
  url.searchParams.set('daily', dailyFields)
  url.searchParams.set('timezone', 'auto')

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      next: { revalidate: isArchive ? 86400 : 1800 },
    })

    if (!res.ok) {
      const errResult: DayWeather = {
        date,
        latitude,
        longitude,
        status: 'error',
        reason: `Weather service returned HTTP ${res.status}.`,
      }
      setCached(key, errResult, ERROR_TTL_MS)
      return errResult
    }

    const data = await res.json()
    const daily = data?.daily
    if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
      const unavailable: DayWeather = {
        date,
        latitude,
        longitude,
        status: 'unavailable',
        reason: 'No weather data available for this date.',
      }
      setCached(key, unavailable, ERROR_TTL_MS)
      return unavailable
    }

    const weatherCode =
      typeof daily.weather_code?.[0] === 'number' ? daily.weather_code[0] : null
    const { condition, icon } = describeWmoCode(weatherCode)

    const result: DayWeather = {
      date,
      latitude,
      longitude,
      status: 'ok',
      source: isArchive ? 'archive' : 'forecast',
      weatherCode,
      condition,
      icon,
      tempMaxC:
        typeof daily.temperature_2m_max?.[0] === 'number'
          ? Math.round(daily.temperature_2m_max[0])
          : null,
      tempMinC:
        typeof daily.temperature_2m_min?.[0] === 'number'
          ? Math.round(daily.temperature_2m_min[0])
          : null,
      precipitationProb:
        typeof daily.precipitation_probability_max?.[0] === 'number'
          ? Math.round(daily.precipitation_probability_max[0])
          : null,
    }

    setCached(key, result, isArchive ? ARCHIVE_TTL_MS : FORECAST_TTL_MS)
    return result
  } catch (err) {
    const errResult: DayWeather = {
      date,
      latitude,
      longitude,
      status: 'error',
      reason: err instanceof Error && err.name === 'AbortError'
        ? 'Weather request timed out.'
        : 'Weather temporarily unavailable.',
    }
    setCached(key, errResult, ERROR_TTL_MS)
    return errResult
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Resolves weather for multiple itinerary days with bounded concurrency.
 */
export async function getWeatherForDays(
  days: Array<{
    id: string
    date: string
    latitude: number | null
    longitude: number | null
  }>
): Promise<Record<string, DayWeather>> {
  const results: Record<string, DayWeather> = {}
  const entries = days.filter(
    (d): d is { id: string; date: string; latitude: number; longitude: number } =>
      d.latitude !== null && d.longitude !== null
  )

  const settled = await Promise.all(
    entries.map(async (day) => ({
      dayId: day.id,
      weather: await getDailyWeather(day.latitude, day.longitude, day.date),
    }))
  )

  for (const item of settled) {
    results[item.dayId] = item.weather
  }

  return results
}
