import { describe, it, expect } from 'vitest'
import { keysForScope } from './keys'

const T = 'trip-1'
const hits = (scope: Parameters<typeof keysForScope>[1], keys: string[]) => keys.filter(keysForScope(T, scope))
const ALL = [
  `/api/trips/${T}`, `/api/trips/${T}/itinerary`, `/api/trips/${T}/budget`, `/api/trips/${T}/expenses`,
  `/api/trips/${T}/bookings`, `/api/trips/${T}/members`, `/api/trips/${T}/packing`, `/api/trips/${T}/journal`,
  `/api/trips/${T}/notes`, `/api/trips/${T}/print`,
]

describe('which cached responses a nudge refreshes', () => {
  it('only this trip, never another trip or non-API keys', () => {
    for (const scope of ['all', 'trip', 'itinerary', 'budget', 'bookings', 'members', 'packing', 'journal'] as const) {
      expect(hits(scope, ['/api/trips/trip-10/itinerary', '/api/trips/trip-1x', '/api/users/me', '/api/photos?tripId=trip-1']), scope).toEqual([])
      expect(keysForScope(T, scope)(['array', 'key'])).toBe(false)
    }
  })
  it('itinerary changes refresh the itinerary and the budget (costs move), not bookings', () => {
    expect(hits('itinerary', ALL)).toEqual([`/api/trips/${T}`, `/api/trips/${T}/itinerary`, `/api/trips/${T}/budget`])
  })
  it('budget, bookings, packing, journal are narrow', () => {
    expect(hits('budget', ALL)).toEqual([`/api/trips/${T}/budget`, `/api/trips/${T}/expenses`])
    expect(hits('bookings', ALL)).toEqual([`/api/trips/${T}/bookings`])
    expect(hits('packing', ALL)).toEqual([`/api/trips/${T}/packing`])
    expect(hits('journal', ALL)).toEqual([`/api/trips/${T}/journal`])
  })
  it('members refresh the roster, the trip (roles) and expenses (names)', () => {
    expect(hits('members', ALL)).toEqual([`/api/trips/${T}`, `/api/trips/${T}/expenses`, `/api/trips/${T}/members`])
  })
  it('all refreshes everything for the trip', () => {
    expect(hits('all', ALL)).toEqual(ALL)
  })
})
