// ============================================================
// Feature 9: Weather Forecast — Shared Types
// ============================================================

export type DayWeatherStatus = 'ok' | 'unavailable' | 'error'

export type DayWeather = {
  date: string // "YYYY-MM-DD"
  latitude: number
  longitude: number
  status: DayWeatherStatus
  source?: 'forecast' | 'archive'
  weatherCode?: number | null
  condition?: string
  icon?: 'sun' | 'partly-cloudy' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'
  tempMaxC?: number | null
  tempMinC?: number | null
  precipitationProb?: number | null
  reason?: string
}

export type TripWeatherResponse = {
  tripId: string
  byDayId: Record<string, DayWeather>
}
