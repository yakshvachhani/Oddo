import { describe, it, expect } from 'vitest'
import {
  computeActivitySuggestions,
  computeRemainingBudgetNumber,
} from '@/lib/utils/suggestions'
import type { Activity } from '@/types'

const baseActivities: Activity[] = [
  {
    id: 'act-1',
    cityId: 'city-tokyo',
    name: 'Senso-ji Temple',
    description: 'Historic Buddhist temple',
    category: 'CULTURE',
    durationMinutes: 90,
    estimatedCost: '0.00',
    currency: 'USD',
    imageUrl: null,
    address: null,
    rating: '4.80',
  },
  {
    id: 'act-2',
    cityId: 'city-tokyo',
    name: 'Tsukiji Market Food Walk',
    description: 'Street food tour',
    category: 'FOOD',
    durationMinutes: 120,
    estimatedCost: '30.00',
    currency: 'USD',
    imageUrl: null,
    address: null,
    rating: '4.70',
  },
  {
    id: 'act-3',
    cityId: 'city-tokyo',
    name: 'Mount Fuji Day Trip',
    description: 'Full day excursion',
    category: 'ADVENTURE',
    durationMinutes: 480,
    estimatedCost: '150.00',
    currency: 'USD',
    imageUrl: null,
    address: null,
    rating: '4.90',
  },
  {
    id: 'act-4',
    cityId: 'city-tokyo',
    name: 'Shibuya Crossing',
    description: 'Iconic crossing',
    category: 'SIGHTSEEING',
    durationMinutes: 30,
    estimatedCost: '0.00',
    currency: 'USD',
    imageUrl: null,
    address: null,
    rating: '4.60',
  },
]

describe('computeActivitySuggestions', () => {
  it('excludes already scheduled activities and filters out over-budget ones by default', () => {
    const result = computeActivitySuggestions({
      candidates: baseActivities,
      scheduledActivityIds: new Set(['act-4']),
      dayCategoryCounts: {},
      tripCategoryCounts: {},
      remainingBudget: 50,
      limit: 6,
    })

    const ids = result.suggestions.map((s) => s.id)
    expect(ids).not.toContain('act-4') // already scheduled
    expect(ids).not.toContain('act-3') // $150 > $50 remaining
    expect(ids).toContain('act-1')
    expect(ids).toContain('act-2')
    expect(result.suggestions.every((s) => s.fitsBudget)).toBe(true)
  })

  it('includes over-budget activities flagged fitsBudget: false when requested', () => {
    const result = computeActivitySuggestions({
      candidates: baseActivities,
      scheduledActivityIds: new Set(),
      dayCategoryCounts: {},
      tripCategoryCounts: {},
      remainingBudget: 40,
      includeOverBudget: true,
      limit: 10,
    })

    const fuji = result.suggestions.find((s) => s.id === 'act-3')
    expect(fuji).toBeDefined()
    expect(fuji?.fitsBudget).toBe(false)
    // Budget-fitting activities should rank before over-budget ones
    expect(result.suggestions[result.suggestions.length - 1].id).toBe('act-3')
  })

  it('filters by category and boosts underrepresented categories', () => {
    const filtered = computeActivitySuggestions({
      candidates: baseActivities,
      scheduledActivityIds: new Set(),
      dayCategoryCounts: {},
      tripCategoryCounts: {},
      remainingBudget: 500,
      categoryFilter: 'FOOD',
    })
    expect(filtered.suggestions.map((s) => s.id)).toEqual(['act-2'])

    const diversity = computeActivitySuggestions({
      candidates: baseActivities.filter((a) => a.estimatedCost === '0.00'),
      scheduledActivityIds: new Set(),
      dayCategoryCounts: { CULTURE: 3 },
      tripCategoryCounts: { CULTURE: 3 },
      remainingBudget: 100,
    })
    expect(diversity.suggestions[0].id).toBe('act-4')
  })

  it('computes remaining budget cleanly', () => {
    expect(computeRemainingBudgetNumber('1000.00', 250.5)).toBe(749.5)
    expect(computeRemainingBudgetNumber(null, 100)).toBeNull()
    expect(computeRemainingBudgetNumber(undefined, 0)).toBeNull()
  })
})
