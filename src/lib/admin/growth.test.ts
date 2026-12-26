import { describe, it, expect } from 'vitest'
import { buildSeries, growthSince } from './growth'

const now = Date.parse('2026-12-26T15:00:00Z')

describe('growth series', () => {
  it('7 days: one bar a day ending today, gaps are zero, older days go to the previous period', () => {
    const s = buildSeries(new Map([['2026-12-26', 3], ['2026-12-20', 1], ['2026-12-19', 5], ['2026-12-12', 9]]), 7, now)
    expect(s.points.map((p) => p.count)).toEqual([1, 0, 0, 0, 0, 0, 3])
    expect(s.points[0]).toMatchObject({ from: '2026-12-20', to: '2026-12-20' })
    expect(s).toMatchObject({ total: 4, previousTotal: 5 }) // 12 Dec is outside both
  })

  it('30 days: thirty bars', () => {
    expect(buildSeries(new Map(), 30, now).points).toHaveLength(30)
  })

  it('90 days: weekly bars that cover exactly 90 days without gaps or overlap', () => {
    const everyDay = new Map(Array.from({ length: 180 }, (_, i) => [new Date(now - i * 86_400_000).toISOString().slice(0, 10), 1]))
    const s = buildSeries(everyDay, 90, now)
    expect(s.points.map((p) => p.count)).toEqual([6, ...Array(12).fill(7)])
    expect(s.points[0].from).toBe('2026-09-28')
    expect(s.points.at(-1)!.to).toBe('2026-12-26')
    expect(s).toMatchObject({ total: 90, previousTotal: 90 })
  })

  it('asks the database for exactly the two periods', () => {
    expect(growthSince(7, now).toISOString()).toBe('2026-12-13T00:00:00.000Z')
  })
})
