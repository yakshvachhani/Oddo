'use client'

// ============================================================
// RouteMetricsBar — Distance, Time, Fuel/Transit Cost & Optimize
// ============================================================

import React, { useState } from 'react'
import { Route, Clock, Fuel, Sparkles, ArrowRight } from 'lucide-react'
import type {
  DayRouteSummary,
  DistanceUnit,
  TravelMode,
  TripActivity,
} from '@/types/trip'
import { optimizeDayRoute } from './routeOptimizer'

interface RouteMetricsBarProps {
  dayId: string
  activities: TripActivity[]
  summary: DayRouteSummary
  mode: TravelMode
  unit: DistanceUnit
  onChangeMode: (mode: TravelMode) => void
  onChangeUnit: (unit: DistanceUnit) => void
  onApplyOptimizedOrder: (orderedActivities: TripActivity[]) => void
}

export function RouteMetricsBar({
  dayId,
  activities,
  summary,
  mode,
  unit,
  onChangeMode,
  onChangeUnit,
  onApplyOptimizedOrder,
}: RouteMetricsBarProps) {
  const [lastSavingsMsg, setLastSavingsMsg] = useState<string | null>(null)

  const handleOptimize = () => {
    const result = optimizeDayRoute(dayId, activities, mode)
    onApplyOptimizedOrder(result.orderedActivities)

    if (result.distanceSavedKm > 0) {
      const savedDist =
        unit === 'MI'
          ? `${(result.distanceSavedKm * 0.621371).toFixed(1)} mi`
          : `${result.distanceSavedKm.toFixed(1)} km`
      setLastSavingsMsg(
        `Route optimized! Saved ${savedDist} and ~${result.timeSavedMinutes} min.`
      )
    } else {
      setLastSavingsMsg('Your stops are already in the shortest order!')
    }
    setTimeout(() => setLastSavingsMsg(null), 4000)
  }

  const displayDist =
    unit === 'MI'
      ? `${summary.totalDistanceMiles.toFixed(1)} mi`
      : `${summary.totalDistanceKm.toFixed(1)} km`
  const displayCost =
    mode === 'TRANSIT'
      ? `$${summary.totalTransitCostUsd.toFixed(2)} transit`
      : mode === 'DRIVE'
      ? `$${summary.totalFuelCostUsd.toFixed(2)} fuel`
      : 'Free walk'

  return (
    <div className="rounded-2xl border border-[#EAE5DA] bg-white p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Metrics */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#14243A] bg-[#F1EDE4] px-2.5 py-1 rounded-lg">
            <Route className="h-3.5 w-3.5 text-[#14243A]" />
            {displayDist}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#252A31] bg-[#F1EDE4] px-2.5 py-1 rounded-lg">
            <Clock className="h-3.5 w-3.5 text-[#A8894F]" />
            {summary.totalDurationMinutes} min
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#4D5D4C] bg-[#879786]/15 border border-emerald-200/70 px-2.5 py-1 rounded-lg">
            <Fuel className="h-3.5 w-3.5" />
            {displayCost}
          </span>
        </div>

        {/* Toggles + Optimize CTA */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#EAE5DA] p-0.5 bg-[#F8F6F1] text-[11px] font-semibold">
            {(['DRIVE', 'TRANSIT', 'WALK'] as TravelMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeMode(m)}
                className={`px-2 py-1 rounded-md transition-colors ${
                  mode === m ? 'bg-white text-[#263F5B] shadow-xs' : 'text-[#77808C]'
                }`}
              >
                {m === 'DRIVE' ? 'Drive' : m === 'TRANSIT' ? 'Transit' : 'Walk'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onChangeUnit(unit === 'KM' ? 'MI' : 'KM')}
            className="px-2 py-1 rounded-lg border border-[#EAE5DA] text-[11px] font-bold text-[#77808C] hover:bg-[#F8F6F1]"
          >
            {unit}
          </button>

          <button
            type="button"
            onClick={handleOptimize}
            disabled={activities.filter((a) => a.coordinates).length < 3}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#263F5B] text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-40 shadow-xs"
            title="Reorder stops to minimize total travel distance"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Optimize Route
          </button>
        </div>
      </div>

      {lastSavingsMsg && (
        <div className="text-xs font-semibold text-[#4D5D4C] bg-[#879786]/15 border border-emerald-200 rounded-xl px-3 py-1.5">
          {lastSavingsMsg}
        </div>
      )}

      {/* Segment-by-segment breakdown */}
      {summary.segments.length > 0 && (
        <div className="flex flex-col gap-1.5 pt-2 border-t border-[#EAE5DA]">
          {summary.segments.map((seg) => (
            <div
              key={`${seg.fromActivityId}-${seg.toActivityId}`}
              className="flex items-center justify-between gap-2 text-[11px] text-[#77808C]"
            >
              <span className="inline-flex items-center gap-1 min-w-0 truncate">
                <span className="font-semibold text-[#252A31] truncate">{seg.fromTitle}</span>
                <ArrowRight className="h-3 w-3 text-[#77808C] shrink-0" />
                <span className="font-semibold text-[#252A31] truncate">{seg.toTitle}</span>
              </span>
              <span className="shrink-0 font-medium text-[#77808C]">
                {unit === 'MI' ? `${seg.distanceMiles.toFixed(1)} mi` : `${seg.distanceKm.toFixed(1)} km`} ·{' '}
                {seg.durationMinutes}m
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
