import { describe, expect, it } from 'vitest'
import { getBudgetAlert } from './budget'

describe('getBudgetAlert', () => {
  it('starts at exactly 80%', () => {
    expect(getBudgetAlert('799.99', '1000')).toBeNull()
    expect(getBudgetAlert('800.00', '1000')).toEqual({ level: 'near', percent: 80 })
  })
  it('separates nearly, exactly and over', () => {
    expect(getBudgetAlert('999.99', '1000')).toEqual({ level: 'near', percent: 99 })
    expect(getBudgetAlert('1000.00', '1000')).toEqual({ level: 'reached', percent: 100 })
    expect(getBudgetAlert('1500', '1000')).toEqual({ level: 'over', percent: 150 })
  })
  it('needs a budget and something planned', () => {
    expect(getBudgetAlert('500', null)).toBeNull()
    expect(getBudgetAlert('0.00', '1000')).toBeNull()
    expect(getBudgetAlert('0.00', '0')).toBeNull()
  })
  it('warns when anything is planned on a zero budget', () => {
    expect(getBudgetAlert('5', '0')).toEqual({ level: 'over', percent: null })
  })
})
