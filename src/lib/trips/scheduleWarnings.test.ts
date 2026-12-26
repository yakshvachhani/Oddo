import { describe, expect, it } from 'vitest'
import type { ItineraryItem } from '@/types'
import { getScheduleWarnings } from './scheduleWarnings'

const item = (title: string, startTime: string | null, endTime: string | null, extra: Partial<ItineraryItem> = {}) =>
  ({ id: title, title, startTime, endTime, durationMinutes: null, latitude: null, longitude: null, category: 'OTHER', ...extra }) as ItineraryItem
const at = (latitude: string, longitude: string) => ({ latitude, longitude })
const SENSOJI = at('35.7148', '139.7967')
const SHIBUYA = at('35.6595', '139.7005') // about 10.6 km away: about 20 min by car
const types = (items: ItineraryItem[]) => getScheduleWarnings(items).map((w) => w.type)

describe('getScheduleWarnings', () => {
  it('says nothing about a comfortable day', () => {
    expect(getScheduleWarnings([item('A', '09:00', '10:00', SENSOJI), item('B', '11:00', '12:00', SHIBUYA)])).toEqual([])
    expect(getScheduleWarnings([])).toEqual([])
  })

  it('flags overlaps in any order, including with an earlier long activity', () => {
    expect(getScheduleWarnings([item('B', '09:30', '11:00'), item('A', '09:00', '10:00')])[0].message).toBe('“A” and “B” overlap.')
    expect(types([item('Long', '09:00', '17:00'), item('X', '10:00', '11:00'), item('Y', '12:00', '13:00')])).toEqual(['overlap', 'overlap'])
  })
  it('uses the duration when there is no end time', () => {
    expect(types([item('A', '09:00', null, { durationMinutes: 90 }), item('B', '10:00', null)])).toEqual(['overlap'])
  })
  it('flags two activities at the same time, but not back to back ones', () => {
    expect(types([item('A', '09:00', null), item('B', '09:00', null)])).toEqual(['overlap'])
    expect(types([item('A', '09:00', '10:00'), item('B', '10:00', '11:00')])).toEqual([])
  })

  it('flags too little travel time and calls it an estimate', () => {
    const [warning] = getScheduleWarnings([item('A', '09:00', '10:00', SENSOJI), item('B', '10:10', '11:00', SHIBUYA)])
    expect(warning.type).toBe('travel')
    expect(warning.message).toMatch(/^Only 10m between “A” and “B”\. Getting there takes about \d+m \(estimate\)\.$/)
  })
  it('does not guess travel without both locations, or after a transport leg', () => {
    expect(types([item('A', '09:00', '10:00', SENSOJI), item('B', '10:00', '11:00')])).toEqual([])
    expect(types([item('Train', '09:00', '10:00', { ...SENSOJI, category: 'TRANSPORT' }), item('B', '10:00', '11:00', SHIBUYA)])).toEqual([])
  })

  it('flags days over 12 hours, counting untimed activities, and not exactly 12', () => {
    expect(types([item('A', '08:00', '20:00')])).toEqual([])
    expect(types([item('A', '08:00', '20:00'), item('B', null, null, { durationMinutes: 30 })])).toEqual(['overfull'])
  })
})
