import { describe, it, expect } from 'vitest'
import { parseConfirmationText } from './parseConfirmation'

describe('parseConfirmationText', () => {
  it('reads a flight confirmation', () => {
    const p = parseConfirmationText(`Your flight is booked
Airline: Air Example
Confirmation number: QX7K2P
Departure: 12 Jun 2027 09:45
Arrival: 12 Jun 2027 13:10
From: Terminal 2, Heathrow`)
    expect(p).toMatchObject({
      type: 'FLIGHT', provider: 'Air Example', confirmationNumber: 'QX7K2P',
      startDateTime: '2027-06-12T09:45', endDateTime: '2027-06-12T13:10', location: 'Terminal 2, Heathrow',
    })
    expect(p.title).toBe('Your flight is booked')
  })

  it('reads a hotel stay with am/pm times and different date styles', () => {
    const p = parseConfirmationText(`Hotel: Grand Plaza
Reservation number: 88213456
Check-in: June 3, 2027 3:00 PM
Check-out: 2027-06-06 11:00 AM
Address: 1 Main St, Lisbon`)
    expect(p).toMatchObject({
      type: 'HOTEL', title: 'Grand Plaza', provider: 'Grand Plaza', confirmationNumber: '88213456',
      startDateTime: '2027-06-03T15:00', endDateTime: '2027-06-06T11:00', location: '1 Main St, Lisbon',
    })
  })

  it('does not mistake ordinary words for a code (old regex took "number")', () => {
    expect(parseConfirmationText('Confirmation number is on your ticket').confirmationNumber).toBeNull()
    expect(parseConfirmationText('Reference: please keep this').confirmationNumber).toBeNull()
    expect(parseConfirmationText('PNR ABCDEF').confirmationNumber).toBe('ABCDEF')
    expect(parseConfirmationText('Ref: ABCDE').confirmationNumber).toBeNull() // five letters, no digit
  })

  it('rejects impossible dates and returns blanks instead of guessing', () => {
    const p = parseConfirmationText('Booking ref: AB12CD\nOn 31 Feb 2027')
    expect(p.startDateTime).toBeNull()
    expect(p.confirmationNumber).toBe('AB12CD')
    expect(p.type).toBe('OTHER')
  })

  it('handles empty, huge and hostile input quickly', () => {
    expect(parseConfirmationText('').found).toEqual([])
    const t0 = Date.now()
    parseConfirmationText('1'.repeat(100_000) + ' ref ' + 'A'.repeat(50_000) + '\n'.repeat(1000))
    parseConfirmationText(('12 ' + 'Jan ').repeat(5000))
    expect(Date.now() - t0).toBeLessThan(2000)
  })
})
