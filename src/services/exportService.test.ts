import { describe, it, expect } from 'vitest'
import { generateIcsCalendar } from './exportService'

describe('generateIcsCalendar', () => {
  it('emits one VEVENT per booking and escapes RFC 5545 special characters', () => {
    const ics = generateIcsCalendar({ title: 'Paris, France' }, [
      {
        id: 'b1',
        type: 'CAR_RENTAL',
        title: 'Hertz; Compact',
        startDateTime: '2027-06-01T09:00:00.000Z',
        location: 'CDG, Terminal 2',
        provider: null,
      },
    ])

    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1)
    expect(ics).toContain('SUMMARY:CAR RENTAL: Hertz\\; Compact')
    expect(ics).toContain('LOCATION:CDG\\, Terminal 2')
    expect(ics).toContain('DTSTART:20270601T090000Z')
    expect(ics).toContain('PRODID:-//TravelPlanner//Paris\\, France//EN')
  })
})
