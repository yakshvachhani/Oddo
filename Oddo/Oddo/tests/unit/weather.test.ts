import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import {
  getDailyWeather,
  describeWmoCode,
  clearWeatherCache,
} from '@/lib/weather/open-meteo'

describe('weather helper (Open-Meteo)', () => {
  beforeEach(() => {
    clearWeatherCache()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('maps WMO weather codes to human-readable labels and icons', () => {
    expect(describeWmoCode(0)).toEqual({ condition: 'Clear sky', icon: 'sun' })
    expect(describeWmoCode(63)).toEqual({ condition: 'Rain', icon: 'rain' })
    expect(describeWmoCode(95)).toEqual({ condition: 'Thunderstorm', icon: 'storm' })
    expect(describeWmoCode(null)).toEqual({ condition: 'Unknown', icon: 'cloud' })
  })

  it('fails gracefully for invalid coordinates or dates', async () => {
    const bad = await getDailyWeather(999, 0, '2026-12-25')
    expect(bad.status).toBe('unavailable')
  })

  it('returns unavailable for dates more than 15 days in the future', async () => {
    const future = new Date(Date.now() + 40 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)

    const result = await getDailyWeather(35.6762, 139.6503, future)
    expect(result.status).toBe('unavailable')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('caches successful Open-Meteo responses', async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        daily: {
          time: [tomorrow],
          weather_code: [1],
          temperature_2m_max: [22.4],
          temperature_2m_min: [14.6],
          precipitation_probability_max: [20],
        },
      }),
    })
    vi.stubGlobal('fetch', mockFetch)

    const first = await getDailyWeather(48.8566, 2.3522, tomorrow)
    const second = await getDailyWeather(48.8566, 2.3522, tomorrow)

    expect(first.status).toBe('ok')
    expect(first.tempMaxC).toBe(22)
    expect(first.tempMinC).toBe(15)
    expect(first.precipitationProb).toBe(20)
    expect(second).toEqual(first)
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('returns graceful error status on network failure', async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')))

    const result = await getDailyWeather(40.7128, -74.006, tomorrow)
    expect(result.status).toBe('error')
    expect(result.reason).toBeTruthy()
  })
})
