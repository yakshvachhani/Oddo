import { describe, expect, it } from 'vitest'
import type { ItineraryDay } from '@/types'
import { directionsUrl, getToday, isAppleMobile, localNow, nextBooking } from './today'

const day = (dayNumber: number, timezone: string | null = null) =>
  ({ id: `d${dayNumber}`, dayNumber, date: `2027-03-0${dayNumber}`, city: timezone ? { timezone } : null, items: [] }) as unknown as ItineraryDay
const trip = { startDate: '2027-03-01', endDate: '2027-03-03' }
const at = (iso: string) => new Date(iso)

describe('localNow', () => {
  it('uses the given timezone, with midnight as 00', () => {
    expect(localNow(at('2027-03-01T15:00:00Z'), 'Asia/Tokyo')).toEqual({ date: '2027-03-02', time: '00:00' })
  })
  it('falls back to the device for an unknown timezone', () => {
    const now = at('2027-03-01T15:00:00Z')
    expect(localNow(now, 'Not/AZone')).toEqual(localNow(now))
  })
})

describe('getToday', () => {
  const tokyo = [day(1, 'Asia/Tokyo'), day(2), day(3)]
  it('uses the date at the destination, not in UTC', () => {
    // Still 28 Feb in UTC, already 1 March in Tokyo
    expect(getToday(trip, tokyo, at('2027-02-28T16:00:00Z'))).toMatchObject({ phase: 'during', day: { id: 'd1' }, now: { time: '01:00' } })
  })
  it('gives days without a city the previous city’s timezone', () => {
    expect(getToday(trip, tokyo, at('2027-03-01T16:00:00Z'))).toMatchObject({ day: { id: 'd2' }, timezone: 'Asia/Tokyo' })
  })
  it('counts the days before the trip', () => {
    expect(getToday(trip, tokyo, at('2027-02-26T03:00:00Z'))).toEqual({ phase: 'before', daysUntil: 3 })
    expect(getToday(trip, tokyo, at('2027-02-28T03:00:00Z'))).toEqual({ phase: 'before', daysUntil: 1 })
  })
  it('ends after the last local day', () => {
    expect(getToday(trip, tokyo, at('2027-03-03T14:59:00Z')).phase).toBe('during')
    expect(getToday(trip, tokyo, at('2027-03-03T15:00:00Z'))).toEqual({ phase: 'after' })
  })
  it('works when the trip changes timezone', () => {
    const days = [day(1, 'Asia/Tokyo'), day(2, 'America/Los_Angeles'), day(3)]
    expect(getToday(trip, days, at('2027-03-04T05:00:00Z'))).toMatchObject({ day: { id: 'd3' }, now: { date: '2027-03-03' } })
  })
  it('is still "during" when the itinerary has no days', () => {
    expect(getToday(trip, [], at('2027-03-02T12:00:00Z'))).toMatchObject({ phase: 'during', day: null, timezone: null })
  })
})

describe('nextBooking', () => {
  const now = { date: '2027-03-01', time: '12:00' }
  const b = (startDateTime: string) => ({ startDateTime })
  it('skips past ones and picks the soonest, whatever the order', () => {
    expect(nextBooking([b('2027-03-03T09:00'), b('2027-03-01T10:30'), b('2027-03-01T18:00')], now)).toEqual(b('2027-03-01T18:00'))
  })
  it('keeps a booking that starts now, or today without a time', () => {
    expect(nextBooking([b('2027-03-01T12:00:00')], now)).not.toBeNull()
    expect(nextBooking([b('2027-03-01')], now)).not.toBeNull()
  })
  it('is null when nothing is left', () => {
    expect(nextBooking([b('2027-02-28')], now)).toBeNull()
  })
})

describe('directions link', () => {
  it('escapes the address and picks the phone’s map', () => {
    expect(directionsUrl('1 Main St & 2nd', false)).toBe('https://www.google.com/maps/dir/?api=1&destination=1%20Main%20St%20%26%202nd')
    expect(directionsUrl('35.1,139.2', true)).toBe('https://maps.apple.com/?daddr=35.1%2C139.2')
  })
  it('recognises iPhones and iPads but not Macs or Android', () => {
    expect(isAppleMobile({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0)', maxTouchPoints: 5 })).toBe(true)
    expect(isAppleMobile({ userAgent: 'Mozilla/5.0 (Macintosh)', maxTouchPoints: 5 })).toBe(true)
    expect(isAppleMobile({ userAgent: 'Mozilla/5.0 (Macintosh)', maxTouchPoints: 0 })).toBe(false)
    expect(isAppleMobile({ userAgent: 'Mozilla/5.0 (Linux; Android 16)', maxTouchPoints: 5 })).toBe(false)
  })
})
