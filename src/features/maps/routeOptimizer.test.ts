import { describe, it, expect } from 'vitest'
import type { TripActivity } from '@/types/trip'
import {
  computeDayRouteSummary,
  optimizeDayRoute,
  latLngToWorldPixel,
  worldPixelToLatLng,
} from './routeOptimizer'

const zigzagActivities: TripActivity[] = [
  {
    id: 'p1',
    dayId: 'd1',
    title: 'West Start',
    category: 'HOTEL',
    slot: 'MORNING',
    startTime: '09:00',
    endTime: '10:00',
    durationMinutes: 60,
    estimatedCostUsd: 100,
    coordinates: { lat: 35.68, lng: 139.68 },
    sortOrder: 0,
  },
  {
    id: 'p2',
    dayId: 'd1',
    title: 'Far East Stop',
    category: 'ATTRACTION',
    slot: 'MORNING',
    startTime: '10:15',
    endTime: '11:15',
    durationMinutes: 60,
    estimatedCostUsd: 0,
    coordinates: { lat: 35.71, lng: 139.81 },
    sortOrder: 1,
  },
  {
    id: 'p3',
    dayId: 'd1',
    title: 'Near West Stop',
    category: 'RESTAURANT',
    slot: 'AFTERNOON',
    startTime: '13:00',
    endTime: '14:00',
    durationMinutes: 60,
    estimatedCostUsd: 20,
    coordinates: { lat: 35.67, lng: 139.69 },
    sortOrder: 2,
  },
  {
    id: 'p4',
    dayId: 'd1',
    title: 'Mid East Stop',
    category: 'ATTRACTION',
    slot: 'EVENING',
    startTime: '18:00',
    endTime: '19:30',
    durationMinutes: 90,
    estimatedCostUsd: 15,
    coordinates: { lat: 35.69, lng: 139.79 },
    sortOrder: 3,
  },
]

describe('routeOptimizer', () => {
  it('calculates segment distance, duration, fuel and transit costs', () => {
    const summary = computeDayRouteSummary('d1', zigzagActivities, 'DRIVE')
    expect(summary.segments).toHaveLength(3)
    expect(summary.totalDistanceKm).toBeGreaterThan(0)
    expect(summary.totalDistanceMiles).toBeCloseTo(summary.totalDistanceKm * 0.621371, 1)
    expect(summary.totalFuelCostUsd).toBeGreaterThan(0)
    expect(summary.totalTransitCostUsd).toBeGreaterThan(0)
  })

  it('reduces total distance when optimizing a zigzag route', () => {
    const result = optimizeDayRoute('d1', zigzagActivities, 'DRIVE')
    expect(result.orderedActivities).toHaveLength(4)
    expect(result.orderedActivities[0].id).toBe('p1') // anchor preserved
    expect(result.optimizedSummary.totalDistanceKm).toBeLessThan(
      result.originalSummary.totalDistanceKm
    )
    expect(result.distanceSavedKm).toBeGreaterThan(0)
  })

  it('round-trips Web Mercator pixel <-> lat/lng conversion accurately', () => {
    const orig = { lat: 48.8566, lng: 2.3522 }
    const px = latLngToWorldPixel(orig.lat, orig.lng, 12)
    const back = worldPixelToLatLng(px.x, px.y, 12)
    expect(back.lat).toBeCloseTo(orig.lat, 4)
    expect(back.lng).toBeCloseTo(orig.lng, 4)
  })
})
