// ============================================================
// Route Optimization & Web Mercator Helpers — Developer 1
// ============================================================
// Pure math helpers for interactive map rendering, route leg
// metrics (km/mi, time, fuel/transit cost), and Nearest-Neighbor
// + 2-Opt route optimization.
// ============================================================

import type {
  Coordinates,
  DayRouteSummary,
  OptimizedRouteResult,
  RouteSegment,
  TravelMode,
  TripActivity,
} from '@/types/trip'
import { estimateSegmentMetrics, haversineDistanceKm, kmToMiles } from '@/services/placesService'

/**
 * Computes sequential route metrics between consecutive pinned activities.
 */
export function computeDayRouteSummary(
  dayId: string,
  activities: TripActivity[],
  mode: TravelMode = 'DRIVE'
): DayRouteSummary {
  const pinned = activities
    .filter((a): a is TripActivity & { coordinates: Coordinates } => Boolean(a.coordinates))
    .sort((a, b) => a.sortOrder - b.sortOrder)

  const segments: RouteSegment[] = []
  let totalDistanceKm = 0
  let totalDurationMinutes = 0
  let totalFuelCostUsd = 0
  let totalTransitCostUsd = 0

  for (let i = 0; i < pinned.length - 1; i++) {
    const from = pinned[i]
    const to = pinned[i + 1]
    const metrics = estimateSegmentMetrics(from.coordinates, to.coordinates, mode)

    segments.push({
      fromActivityId: from.id,
      toActivityId: to.id,
      fromTitle: from.title,
      toTitle: to.title,
      ...metrics,
    })

    totalDistanceKm += metrics.distanceKm
    totalDurationMinutes += metrics.durationMinutes
    totalFuelCostUsd += metrics.estimatedFuelCostUsd
    totalTransitCostUsd += metrics.estimatedTransitCostUsd
  }

  totalDistanceKm = Math.round(totalDistanceKm * 100) / 100

  return {
    dayId,
    mode,
    totalDistanceKm,
    totalDistanceMiles: kmToMiles(totalDistanceKm),
    totalDurationMinutes,
    totalFuelCostUsd: Math.round(totalFuelCostUsd * 100) / 100,
    totalTransitCostUsd: Math.round(totalTransitCostUsd * 100) / 100,
    segments,
  }
}

function routePathDistanceKm(stops: Array<TripActivity & { coordinates: Coordinates }>): number {
  let sum = 0
  for (let i = 0; i < stops.length - 1; i++) {
    sum += haversineDistanceKm(stops[i].coordinates, stops[i + 1].coordinates)
  }
  return sum
}

/**
 * Optimizes a day's pinned stops using Nearest-Neighbor initialization
 * followed by 2-Opt local search to minimize total travel distance.
 * Preserves the first stop (e.g. starting hotel/checkpoint) as the anchor.
 * Activities without coordinates are kept appended at the end.
 */
export function optimizeDayRoute(
  dayId: string,
  activities: TripActivity[],
  mode: TravelMode = 'DRIVE'
): OptimizedRouteResult {
  const sorted = [...activities].sort((a, b) => a.sortOrder - b.sortOrder)
  const originalSummary = computeDayRouteSummary(dayId, sorted, mode)

  const pinned = sorted.filter(
    (a): a is TripActivity & { coordinates: Coordinates } => Boolean(a.coordinates)
  )
  const unpinned = sorted.filter((a) => !a.coordinates)

  if (pinned.length <= 2) {
    return {
      orderedActivities: sorted,
      originalSummary,
      optimizedSummary: originalSummary,
      distanceSavedKm: 0,
      timeSavedMinutes: 0,
    }
  }

  // Step 1: Nearest-Neighbor path starting from index 0
  const remaining = pinned.slice(1)
  const path: Array<TripActivity & { coordinates: Coordinates }> = [pinned[0]]

  while (remaining.length > 0) {
    const last = path[path.length - 1]
    let bestIdx = 0
    let bestDist = Infinity
    for (let i = 0; i < remaining.length; i++) {
      const dist = haversineDistanceKm(last.coordinates, remaining[i].coordinates)
      if (dist < bestDist) {
        bestDist = dist
        bestIdx = i
      }
    }
    path.push(remaining.splice(bestIdx, 1)[0])
  }

  // Step 2: 2-Opt improvement pass (keeps start index 0 fixed)
  let improved = true
  let guard = 0
  while (improved && guard < 20) {
    improved = false
    guard++
    for (let i = 1; i < path.length - 1; i++) {
      for (let j = i + 1; j < path.length; j++) {
        const candidate = [
          ...path.slice(0, i),
          ...path.slice(i, j + 1).reverse(),
          ...path.slice(j + 1),
        ]
        if (routePathDistanceKm(candidate) + 1e-6 < routePathDistanceKm(path)) {
          path.splice(0, path.length, ...candidate)
          improved = true
        }
      }
    }
  }

  // Only adopt new order if it is actually shorter than original
  const originalDist = routePathDistanceKm(pinned)
  const optimizedDist = routePathDistanceKm(path)
  const finalPinned = optimizedDist + 1e-6 < originalDist ? path : pinned

  const reindexed = [...finalPinned, ...unpinned].map((act, idx) => ({
    ...act,
    sortOrder: idx,
  }))
  const optimizedSummary = computeDayRouteSummary(dayId, reindexed, mode)

  return {
    orderedActivities: reindexed,
    originalSummary,
    optimizedSummary,
    distanceSavedKm: Math.max(
      0,
      Math.round((originalSummary.totalDistanceKm - optimizedSummary.totalDistanceKm) * 100) / 100
    ),
    timeSavedMinutes: Math.max(
      0,
      originalSummary.totalDurationMinutes - optimizedSummary.totalDurationMinutes
    ),
  }
}

// ─── Web Mercator Projection Utilities ───────────────────────

const TILE_SIZE = 256

export function latLngToWorldPixel(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat))
  const scale = TILE_SIZE * Math.pow(2, zoom)
  const x = ((lng + 180) / 360) * scale
  const sinLat = Math.sin((clampedLat * Math.PI) / 180)
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale
  return { x, y }
}

export function worldPixelToLatLng(x: number, y: number, zoom: number): Coordinates {
  const scale = TILE_SIZE * Math.pow(2, zoom)
  const lng = (x / scale) * 360 - 180
  const n = Math.PI - (2 * Math.PI * y) / scale
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
  return { lat, lng }
}

export function computeBoundsCenterAndZoom(
  points: Coordinates[],
  widthPx = 640,
  heightPx = 420
): { center: Coordinates; zoom: number } {
  if (points.length === 0) {
    return { center: { lat: 35.6762, lng: 139.6503 }, zoom: 11 }
  }
  if (points.length === 1) {
    return { center: points[0], zoom: 13 }
  }

  let minLat = Infinity
  let maxLat = -Infinity
  let minLng = Infinity
  let maxLng = -Infinity
  for (const p of points) {
    minLat = Math.min(minLat, p.lat)
    maxLat = Math.max(maxLat, p.lat)
    minLng = Math.min(minLng, p.lng)
    maxLng = Math.max(maxLng, p.lng)
  }

  const center = {
    lat: (minLat + maxLat) / 2,
    lng: (minLng + maxLng) / 2,
  }

  for (let z = 15; z >= 0; z--) {
    const nw = latLngToWorldPixel(maxLat, minLng, z)
    const se = latLngToWorldPixel(minLat, maxLng, z)
    const spanX = Math.abs(se.x - nw.x)
    const spanY = Math.abs(se.y - nw.y)
    if (spanX < widthPx * 0.72 && spanY < heightPx * 0.68) {
      return { center, zoom: z }
    }
  }

  return { center, zoom: 0 }
}
