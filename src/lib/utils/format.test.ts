import { describe, expect, it } from 'vitest'
import { formatAmount } from './budget'
import { formatDateTime, formatDisplayDate } from './date'
import { formatCoordinates } from './geo'

describe('shared display formats', () => {
  it('money: symbol, thousands separator, and the cents the currency really has', () => {
    expect(formatAmount('4500', 'USD')).toBe('$4,500.00')
    expect(formatAmount(1250.5, 'eur')).toBe('€1,250.50')
    expect(formatAmount(1200, 'JPY')).toBe('¥1,200')
    expect(formatAmount('not a number', 'USD')).toBe('—')
  })

  it('dates: with a time only when there is one', () => {
    expect(formatDisplayDate('2027-03-01')).toBe('Mar 1, 2027')
    expect(formatDateTime('2027-03-01')).toBe('Mar 1, 2027')
    expect(formatDateTime('2027-03-01T10:30')).toBe('Mar 1, 2027, 10:30 AM')
    expect(formatDateTime('soon')).toBe('soon')
  })

  it('coordinates: names the hemisphere instead of a negative north', () => {
    expect(formatCoordinates('-33.8688', '151.2093')).toBe('33.87°S, 151.21°E')
    expect(formatCoordinates('40.71', null)).toBeNull()
  })
})
