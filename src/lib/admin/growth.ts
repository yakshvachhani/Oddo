// Turns "rows per day" into the bars of the growth charts. Days are UTC.

import type { GrowthRange, GrowthSeries } from '@/lib/admin/types'

const DAY = 86_400_000
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
export const utcDayStart = (now: number) => Math.floor(now / DAY) * DAY

/** First day needed: the chosen period plus the one before it, for comparison. */
export const growthSince = (days: GrowthRange, now: number) => new Date(utcDayStart(now) - (2 * days - 1) * DAY)

/**
 * `perDay` maps "YYYY-MM-DD" to a count. 7 and 30 days give one bar per day.
 * 90 days gives one bar per week, ending today, so the first covers 6 days.
 */
export function buildSeries(perDay: Map<string, number>, days: GrowthRange, now: number): GrowthSeries {
  const today = utcDayStart(now)
  const at = (daysAgo: number) => perDay.get(iso(today - daysAgo * DAY)) ?? 0
  const sum = (from: number, to: number) => {
    let n = 0
    for (let d = from; d >= to; d--) n += at(d)
    return n
  }
  const step = days === 90 ? 7 : 1
  const points: GrowthSeries['points'] = []
  for (let to = 0; to < days; to += step) {
    const from = Math.min(to + step - 1, days - 1)
    points.unshift({ from: iso(today - from * DAY), to: iso(today - to * DAY), count: sum(from, to) })
  }
  return { total: sum(days - 1, 0), previousTotal: sum(2 * days - 1, days), points }
}
