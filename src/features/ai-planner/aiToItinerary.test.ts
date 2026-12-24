import { describe, it, expect } from 'vitest'
import type { AISuggestedActivity } from '@/types/trip'
import { aiActivityToItemRequest } from './aiToItinerary'

const base: AISuggestedActivity = {
  id: 'ai-1-0',
  slot: 'MORNING',
  title: 'Senso-ji Temple',
  description: 'Historic temple in Asakusa',
  category: 'ATTRACTION',
  startTime: '09:00',
  endTime: '11:00',
  durationMinutes: 120,
  estimatedCostUsd: 0,
  coordinates: { lat: 35.7148, lng: 139.7967 },
  address: '2-3-1 Asakusa, Taito City',
}

describe('aiActivityToItemRequest', () => {
  it('maps category, coordinates and address onto an itinerary item', () => {
    const req = aiActivityToItemRequest(base, 'USD', 3)
    expect(req).toMatchObject({
      title: 'Senso-ji Temple',
      category: 'SIGHTSEEING',
      startTime: '09:00',
      endTime: '11:00',
      sortOrder: 3,
      latitude: 35.7148,
      longitude: 139.7967,
      notes: '2-3-1 Asakusa, Taito City',
      currency: 'USD',
    })
    expect(req.estimatedCost).toBeUndefined() // free activity → no budget item
  })

  it('drops an end time that is not after the start time', () => {
    const req = aiActivityToItemRequest({ ...base, startTime: '20:00', endTime: '19:00' }, 'USD', 0)
    expect(req.endTime).toBeUndefined()
  })

  it('keeps USD costs as-is for USD trips', () => {
    const req = aiActivityToItemRequest({ ...base, category: 'RESTAURANT', estimatedCostUsd: 40 }, 'USD', 0)
    expect(req.category).toBe('FOOD')
    expect(req.estimatedCost).toBe(40)
  })
})
