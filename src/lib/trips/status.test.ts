import { describe, expect, it } from 'vitest'
import { effectiveStatus, storedStatusesFor } from './status'

const trip = (status: string, ...zones: Array<string | null>) => ({
  status,
  startDate: new Date('2027-06-10'),
  endDate: new Date('2027-06-12'),
  itineraryDays: zones.map((timezone) => ({ city: { timezone } })),
})
const at = (iso: string) => new Date(iso)

describe('effectiveStatus', () => {
  it.each([
    ['2027-06-09T12:00:00Z', 'PLANNED'],
    ['2027-06-10T00:00:00Z', 'ONGOING'],
    ['2027-06-12T23:59:00Z', 'ONGOING'],
    ['2027-06-13T00:00:00Z', 'COMPLETED'],
  ])('follows the dates: %s is %s', (now, expected) => {
    for (const stored of ['PLANNED', 'ONGOING']) expect(effectiveStatus(trip(stored), at(now))).toBe(expected)
  })

  it.each(['DRAFT', 'CANCELLED', 'COMPLETED'])('keeps %s, which someone chose', (stored) => {
    for (const now of ['2027-01-01T00:00:00Z', '2027-06-11T00:00:00Z', '2028-01-01T00:00:00Z'])
      expect(effectiveStatus(trip(stored), at(now))).toBe(stored)
  })

  it("uses the destination's date", () => {
    // 16:00 UTC on the 9th is already the 10th in Tokyo, still the 9th in New York
    const now = at('2027-06-09T16:00:00Z')
    expect(effectiveStatus(trip('PLANNED', 'Asia/Tokyo'), now)).toBe('ONGOING')
    expect(effectiveStatus(trip('PLANNED', 'America/New_York'), now)).toBe('PLANNED')
  })

  it('starts by the first city and ends by the last', () => {
    // Tokyo then New York: still the 12th where the trip ends
    expect(effectiveStatus(trip('PLANNED', 'Asia/Tokyo', 'America/New_York'), at('2027-06-13T02:00:00Z'))).toBe('ONGOING')
  })

  it('falls back to UTC for an unknown or missing zone', () => {
    const now = at('2027-06-09T16:00:00Z')
    expect(effectiveStatus(trip('PLANNED', 'Not/AZone'), now)).toBe('PLANNED')
    expect(effectiveStatus(trip('PLANNED', null), now)).toBe('PLANNED')
  })

  it('narrows filters to the stored values that can match', () => {
    expect(storedStatusesFor('ONGOING')).toEqual(['PLANNED', 'ONGOING'])
    expect(storedStatusesFor('COMPLETED')).toEqual(['COMPLETED', 'PLANNED', 'ONGOING'])
    expect(storedStatusesFor('CANCELLED')).toEqual(['CANCELLED'])
  })
})
