import { describe, it, expect } from 'vitest'
import {
  buildExpenseSplits,
  calculateSimplifiedDebts,
  validateSplitInput,
} from './debtCalculator'

const members = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

describe('buildExpenseSplits', () => {
  it('splits equally and pushes the rounding remainder onto the first member', () => {
    const splits = buildExpenseSplits(100, ['a', 'b', 'c'], 'equal')
    expect(splits.map((s) => s.amount)).toEqual([33.34, 33.33, 33.33])
    expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBeCloseTo(100, 2)
  })

  it('splits by percentage', () => {
    const splits = buildExpenseSplits(200, ['a', 'b'], 'percentage', { a: 75, b: 25 })
    expect(splits).toEqual([
      { memberId: 'a', percentage: 75, amount: 150, isSettled: false },
      { memberId: 'b', percentage: 25, amount: 50, isSettled: false },
    ])
  })
})

describe('validateSplitInput', () => {
  it('rejects percentages that do not total 100', () => {
    expect(validateSplitInput(50, ['a', 'b'], 'percentage', { a: 60, b: 30 })).toMatch(/100/)
    expect(validateSplitInput(50, ['a', 'b'], 'percentage', { a: 60, b: 40 })).toBeNull()
  })

  it('rejects unequal amounts that do not total the expense', () => {
    expect(validateSplitInput(50, ['a', 'b'], 'unequal', { a: 20, b: 20 })).toMatch(/50/)
    expect(validateSplitInput(50, ['a', 'b'], 'unequal', { a: 30, b: 20 })).toBeNull()
  })
})

describe('calculateSimplifiedDebts', () => {
  it('nets a shared expense into transfers to the payer', () => {
    const transfers = calculateSimplifiedDebts(
      [{ paidByMemberId: 'a', splits: buildExpenseSplits(90, ['a', 'b', 'c'], 'equal') }],
      members
    )
    expect(transfers).toEqual([
      { fromMemberId: 'b', toMemberId: 'a', amount: 30 },
      { fromMemberId: 'c', toMemberId: 'a', amount: 30 },
    ])
  })

  it('drops settled shares without over-crediting the payer', () => {
    const splits = buildExpenseSplits(90, ['a', 'b', 'c'], 'equal')
    splits[1] = { ...splits[1], isSettled: true } // b paid a back
    const transfers = calculateSimplifiedDebts([{ paidByMemberId: 'a', splits }], members)
    expect(transfers).toEqual([{ fromMemberId: 'c', toMemberId: 'a', amount: 30 }])
  })

  it('cancels out offsetting debts', () => {
    const transfers = calculateSimplifiedDebts(
      [
        { paidByMemberId: 'a', splits: buildExpenseSplits(40, ['a', 'b'], 'equal') },
        { paidByMemberId: 'b', splits: buildExpenseSplits(40, ['a', 'b'], 'equal') },
      ],
      members
    )
    expect(transfers).toEqual([])
  })
})
