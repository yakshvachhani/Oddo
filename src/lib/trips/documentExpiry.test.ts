import { describe, expect, it } from 'vitest'
import type { DocumentCategory } from '@/types'
import { getExpiryProblem } from './documentExpiry'

const check = (expiryDate: string | null, category: DocumentCategory = 'PASSPORT') =>
  getExpiryProblem({ category, expiryDate }, '2027-03-04', '2027-01-10')

describe('getExpiryProblem', () => {
  it('flags documents by when they run out', () => {
    expect(check('2027-01-09')).toBe('expired')
    expect(check('2027-01-10')).toBe('before-trip-ends')
    expect(check('2027-03-03')).toBe('before-trip-ends')
    expect(check('2027-03-04')).toBe('within-6-months')
    expect(check('2027-09-04')).toBe('within-6-months')
    expect(check('2027-09-05')).toBeNull()
  })
  it('checks visas, but not other documents', () => {
    expect(check('2027-03-01', 'VISA')).toBe('before-trip-ends')
    expect(check('2027-03-01', 'TICKET')).toBeNull()
  })
  it('ignores missing or unreadable dates', () => {
    expect(check(null)).toBeNull()
    expect(check('next year')).toBeNull()
  })
})
