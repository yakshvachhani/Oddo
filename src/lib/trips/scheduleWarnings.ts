// ============================================================
// Schedule warnings for one day. Advice only: nothing here blocks saving.
// Travel times are rough estimates from straight-line distance.
// ============================================================

import type { ItineraryItem } from '@/types'
import { estimateSegmentMetrics } from '@/services/placesService'
import { formatDuration } from '@/lib/utils/date'

/** A day with more planned time than this (activities + travel) is "overfull" */
export const FULL_DAY_MINUTES = 12 * 60
/** Shorter hops are assumed to be walked */
const WALK_KM = 1.5

export interface ScheduleWarning {
  type: 'overlap' | 'travel' | 'overfull'
  message: string
}

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

const coordinates = (item: ItineraryItem) =>
  item.latitude !== null && item.longitude !== null
    ? { lat: Number(item.latitude), lng: Number(item.longitude) }
    : null

function travelMinutes(from: ItineraryItem, to: ItineraryItem): number | null {
  const a = coordinates(from)
  const b = coordinates(to)
  // A train or flight ends somewhere else than its saved location
  if (!a || !b || from.category === 'TRANSPORT') return null
  const walk = estimateSegmentMetrics(a, b, 'WALK')
  return walk.distanceKm <= WALK_KM ? walk.durationMinutes : estimateSegmentMetrics(a, b, 'DRIVE').durationMinutes
}

export function getScheduleWarnings(items: ItineraryItem[]): ScheduleWarning[] {
  const warnings: ScheduleWarning[] = []
  const timed = items
    .filter((item) => item.startTime)
    .map((item) => {
      const start = toMinutes(item.startTime!)
      const end = item.endTime ? toMinutes(item.endTime) : start + (item.durationMinutes ?? 0)
      return { item, start, end: Math.max(end, start) }
    })
    .sort((a, b) => a.start - b.start || a.end - b.end)

  let travelTotal = 0
  timed.forEach((current, i) => {
    let overlapsPrevious = false
    for (const earlier of timed.slice(0, i)) {
      if (current.start < earlier.end || current.start === earlier.start) {
        overlapsPrevious ||= earlier === timed[i - 1]
        warnings.push({ type: 'overlap', message: `“${earlier.item.title}” and “${current.item.title}” overlap.` })
      }
    }
    const previous = timed[i - 1]
    const travel = previous ? travelMinutes(previous.item, current.item) : null
    if (travel === null) return
    travelTotal += travel
    const gap = current.start - previous.end
    if (!overlapsPrevious && gap < travel) {
      warnings.push({
        type: 'travel',
        message: `${gap === 0 ? 'No time' : `Only ${formatDuration(gap)}`} between “${previous.item.title}” and “${current.item.title}”. Getting there takes about ${formatDuration(travel)} (estimate).`,
      })
    }
  })

  const planned = items.reduce((sum, item) => {
    const slot = timed.find((t) => t.item === item)
    return sum + (slot && slot.end > slot.start ? slot.end - slot.start : (item.durationMinutes ?? 0))
  }, 0)
  if (planned + travelTotal > FULL_DAY_MINUTES) {
    const travelNote = travelTotal > 0 ? `, including about ${formatDuration(travelTotal)} of travel (estimate)` : ''
    warnings.push({
      type: 'overfull',
      message: `This day is very full: ${formatDuration(planned + travelTotal)} planned${travelNote}.`,
    })
  }
  return warnings
}
