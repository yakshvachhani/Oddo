'use client'

// ============================================================
// Feature 9: WeatherBadge Component
// Compact weather pill for Calendar cells, DayCards & Timeline.
// Fails gracefully (renders nothing when unavailable/error unless verbose).
// ============================================================

import React from 'react'
import {
  Sun,
  CloudSun,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Droplets,
} from 'lucide-react'
import type { DayWeather } from '@/types/weather'

interface WeatherBadgeProps {
  weather?: DayWeather | null
  compact?: boolean
  showUnavailable?: boolean
}

const WEATHER_ICONS = {
  sun: Sun,
  'partly-cloudy': CloudSun,
  cloud: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
}

const WEATHER_COLORS = {
  sun: 'bg-amber-50 text-amber-700 border-amber-200/80',
  'partly-cloudy': 'bg-sky-50 text-sky-700 border-sky-200/80',
  cloud: 'bg-slate-100 text-slate-700 border-slate-200',
  fog: 'bg-slate-100 text-slate-600 border-slate-200',
  drizzle: 'bg-blue-50 text-blue-700 border-blue-200/80',
  rain: 'bg-blue-50 text-blue-800 border-blue-200',
  snow: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  storm: 'bg-indigo-50 text-indigo-800 border-indigo-200',
}

export function WeatherBadge({
  weather,
  compact = false,
  showUnavailable = false,
}: WeatherBadgeProps) {
  if (!weather) return null

  if (weather.status !== 'ok') {
    if (!showUnavailable) return null
    return (
      <span
        className="inline-flex items-center gap-1 text-[10px] text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200"
        title={weather.reason || 'Weather forecast unavailable'}
      >
        <Cloud className="h-3 w-3" />
        No forecast
      </span>
    )
  }

  const iconKey = weather.icon ?? 'cloud'
  const Icon = WEATHER_ICONS[iconKey] ?? Cloud
  const colorClass = WEATHER_COLORS[iconKey] ?? WEATHER_COLORS.cloud
  const max = weather.tempMaxC !== null && weather.tempMaxC !== undefined ? `${weather.tempMaxC}°` : ''
  const min = weather.tempMinC !== null && weather.tempMinC !== undefined ? `${weather.tempMinC}°` : ''
  const tempRange = max && min ? `${max}/${min}` : max || min
  const tooltip = [
    weather.condition,
    tempRange ? `${tempRange}C` : '',
    weather.precipitationProb !== null && weather.precipitationProb !== undefined
      ? `Rain chance: ${weather.precipitationProb}%`
      : '',
    weather.source === 'archive' ? 'Historical weather' : 'Forecast',
  ]
    .filter(Boolean)
    .join(' · ')

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[9px] font-semibold px-1.5 py-0.5 rounded border ${colorClass}`}
        title={tooltip}
      >
        <Icon className="h-2.5 w-2.5 shrink-0" />
        {max && <span>{max}</span>}
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${colorClass}`}
      title={tooltip}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{weather.condition}</span>
      {tempRange && <span className="font-bold">{tempRange}C</span>}
      {weather.precipitationProb !== null &&
        weather.precipitationProb !== undefined &&
        weather.precipitationProb > 0 && (
          <span className="inline-flex items-center gap-0.5 opacity-80">
            <Droplets className="h-2.5 w-2.5" />
            {weather.precipitationProb}%
          </span>
        )}
    </span>
  )
}
