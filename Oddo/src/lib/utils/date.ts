// ============================================================
// Date Utilities
// Owner: Yaksh
// ============================================================

import {
  format,
  addDays,
  differenceInCalendarDays,
  parseISO,
  isValid,
  isAfter,
  isBefore,
  isSameDay,
} from 'date-fns'
import type { TripStatus } from '@/types'

/**
 * Formats a date string "YYYY-MM-DD" to "Mar 1, 2025" display format.
 */
export function formatDisplayDate(dateStr: string): string {
  const date = parseISO(dateStr)
  if (!isValid(date)) return dateStr
  return format(date, 'MMM d, yyyy')
}

/**
 * Formats a date string "YYYY-MM-DD" to "Monday, March 1" format.
 */
export function formatLongDate(dateStr: string): string {
  const date = parseISO(dateStr)
  if (!isValid(date)) return dateStr
  return format(date, 'EEEE, MMMM d')
}

/**
 * Returns the number of days in a trip (inclusive of both start and end).
 * e.g. March 1 – March 3 = 3 days
 */
export function tripDurationDays(startDate: string, endDate: string): number {
  const start = parseISO(startDate)
  const end = parseISO(endDate)
  return differenceInCalendarDays(end, start) + 1
}

/**
 * Computes the date for a given day number within a trip.
 * dayNumber is 1-indexed.
 * e.g. dayNumberToDate("2025-03-01", 3) → "2025-03-03"
 */
export function dayNumberToDate(startDate: string, dayNumber: number): string {
  const start = parseISO(startDate)
  const date = addDays(start, dayNumber - 1)
  return format(date, 'yyyy-MM-dd')
}

/**
 * Generates an array of "YYYY-MM-DD" strings for every day in the range.
 */
export function generateDateRange(startDate: string, endDate: string): string[] {
  const start = parseISO(startDate)
  const end = parseISO(endDate)
  const days: string[] = []
  let current = start
  while (!isAfter(current, end)) {
    days.push(format(current, 'yyyy-MM-dd'))
    current = addDays(current, 1)
  }
  return days
}

/**
 * Formats a "HH:MM" time string to "9:00 AM" display format.
 */
export function formatTime(timeStr: string | null): string {
  if (!timeStr) return ''
  const [hours, minutes] = timeStr.split(':').map(Number)
  const ampm = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12
  return `${displayHour}:${String(minutes).padStart(2, '0')} ${ampm}`
}

/**
 * Formats a time range: "9:00 AM – 11:00 AM" or "All day".
 */
export function formatTimeRange(
  startTime: string | null,
  endTime: string | null
): string {
  if (!startTime) return 'All day'
  if (!endTime) return formatTime(startTime)
  return `${formatTime(startTime)} – ${formatTime(endTime)}`
}

/**
 * Formats duration in minutes: "2h 30m", "1h", "45m"
 */
export function formatDuration(minutes: number | null): string {
  if (!minutes) return ''
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

/**
 * Derives the effective TripStatus based on today's calendar date vs trip dates.
 * - CANCELLED is always manual and never overwritten automatically.
 * - DRAFT stays DRAFT until finalized/planned.
 * - PLANNED / ONGOING / COMPLETED are derived strictly from startDate and endDate.
 */
export function computeTripStatus(
  startDate: string,
  endDate: string,
  storedStatus: string,
  referenceDate: Date = new Date()
): TripStatus {
  if (storedStatus === 'CANCELLED') return 'CANCELLED'
  if (storedStatus === 'DRAFT') return 'DRAFT'

  const today = format(referenceDate, 'yyyy-MM-dd')
  const start = startDate.slice(0, 10)
  const end = endDate.slice(0, 10)

  if (today > end) return 'COMPLETED'
  if (today >= start && today <= end) return 'ONGOING'
  return 'PLANNED'
}

export { isAfter, isBefore, isSameDay, parseISO, isValid, format, addDays }
