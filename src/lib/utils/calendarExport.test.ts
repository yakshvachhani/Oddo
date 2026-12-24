import { describe, it, expect } from 'vitest'
import { buildGoogleCalendarUrl, itineraryItemToEvent } from './calendarExport'

const q = (url: string) => new URL(url).searchParams

describe('Google Calendar links', () => {
  it('timed activities use floating local time (no Z) so Google applies the viewer\'s timezone', () => {
    const url = buildGoogleCalendarUrl(
      itineraryItemToEvent({ id: 'a', title: 'Louvre', date: '2027-06-01', startTime: '09:30', endTime: '12:00', description: 'Tickets & map' })
    )
    expect(url.startsWith('https://calendar.google.com/calendar/render?')).toBe(true)
    expect(q(url).get('action')).toBe('TEMPLATE')
    expect(q(url).get('text')).toBe('Louvre')
    expect(q(url).get('dates')).toBe('20270601T093000/20270601T120000')
    expect(q(url).get('details')).toBe('Tickets & map')
  })

  it('falls back to duration, then one hour, when there is no end time', () => {
    expect(q(buildGoogleCalendarUrl(itineraryItemToEvent({ id: 'a', title: 'x', date: '2027-06-01', startTime: '23:30', durationMinutes: 90 }))).get('dates'))
      .toBe('20270601T233000/20270602T010000')
    expect(q(buildGoogleCalendarUrl(itineraryItemToEvent({ id: 'a', title: 'x', date: '2027-06-01', startTime: '10:00' }))).get('dates'))
      .toBe('20270601T100000/20270601T110000')
  })

  it('activities without a usable time become all-day events with an exclusive end', () => {
    for (const startTime of [null, undefined, '', 'late']) {
      const url = buildGoogleCalendarUrl(itineraryItemToEvent({ id: 'a', title: 'Beach', date: '2027-06-30', startTime }))
      expect(q(url).get('dates')).toBe('20270630/20270701')
    }
  })

  it('a whole trip is one all-day event covering both end days', () => {
    const url = buildGoogleCalendarUrl({
      id: 't', title: 'Paris', allDay: true,
      startDate: new Date('2027-06-01T00:00:00Z'), endDate: new Date('2027-06-04T00:00:00Z'),
    })
    expect(q(url).get('dates')).toBe('20270601/20270605')
  })

  it('keeps the original behaviour for plain events', () => {
    const url = buildGoogleCalendarUrl({ id: 'x', title: 'T', startDate: new Date('2027-06-01T09:00:00Z'), endDate: new Date('2027-06-01T10:00:00Z') })
    expect(q(url).get('dates')).toBe('20270601T090000Z/20270601T100000Z')
  })
})
