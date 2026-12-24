import { describe, it, expect } from 'vitest'
import { extractPlaceCandidates, detectSourceType } from './urlImport'
import { estimateDailyTripCost } from './costEstimator'

describe('urlImport (text only, never fetches)', () => {
  it('guesses a title from a link without opening it', () => {
    const [c] = extractPlaceCandidates('https://www.instagram.com/p/eiffel-tower-sunset/')
    expect(c).toMatchObject({ sourceType: 'instagram', title: 'eiffel tower sunset', sourceUrl: 'https://www.instagram.com/p/eiffel-tower-sunset/' })
  })
  it('splits typed names and caps the list', () => {
    expect(extractPlaceCandidates('Louvre, Montmartre\nSeine cruise').map((c) => c.title)).toEqual(['Louvre', 'Montmartre', 'Seine cruise'])
    expect(extractPlaceCandidates(Array.from({ length: 30 }, (_, i) => `Place ${i}`).join(',')).length).toBe(10)
  })
  it('handles empty and malformed input', () => {
    expect(extractPlaceCandidates('   ')).toEqual([])
    expect(detectSourceType('hello')).toBe('text')
    expect(extractPlaceCandidates('http://')[0].sourceType).toBe('blog')
  })
})

describe('costEstimator', () => {
  it('uses the city table and falls back to a default', () => {
    expect(estimateDailyTripCost('Paris, France', 'BUDGET').dailyTotal).toBe(95)
    expect(estimateDailyTripCost('Nowhere', 'LUXURY').dailyTotal).toBe(520)
  })
})
