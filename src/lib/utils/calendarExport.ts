/**
 * Generates an RFC 5545 .ics calendar file string for a trip and its days/activities.
 */
export interface CalendarEventInput {
  id: string
  title: string
  description?: string | null
  location?: string | null
  startDate: Date
  endDate: Date
  /** All-day event: dates are written as YYYYMMDD and the end day is exclusive (Google's rule) */
  allDay?: boolean
  /**
   * Wall-clock time with no timezone: startDate/endDate hold the time in their UTC
   * fields and Google applies the viewer's own calendar timezone. Use for
   * itinerary times like "09:30", which have no zone of their own.
   */
  floating?: boolean
}

function formatIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
}

export function generateIcsContent(tripTitle: string, events: CalendarEventInput[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GlobeTrotter//Luxury Travel Planner//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeIcsText(tripTitle)}`,
  ]

  for (const ev of events) {
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${ev.id}@globetrotter.app`)
    lines.push(`DTSTAMP:${formatIcsDate(new Date())}`)
    lines.push(`DTSTART:${formatIcsDate(ev.startDate)}`)
    lines.push(`DTEND:${formatIcsDate(ev.endDate)}`)
    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`)
    if (ev.description) lines.push(`DESCRIPTION:${escapeIcsText(ev.description)}`)
    if (ev.location) lines.push(`LOCATION:${escapeIcsText(ev.location)}`)
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function downloadIcsFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.ics') ? filename : `${filename}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function formatGoogleDate(date: Date, event: CalendarEventInput, isEnd: boolean): string {
  if (event.allDay) {
    const d = new Date(date)
    // Google treats the end of an all-day event as exclusive
    if (isEnd) d.setUTCDate(d.getUTCDate() + 1)
    return d.toISOString().slice(0, 10).replace(/-/g, '')
  }
  const stamp = formatIcsDate(date)
  return event.floating ? stamp.replace(/Z$/, '') : stamp
}

export function buildGoogleCalendarUrl(event: CalendarEventInput): string {
  const dates = `${formatGoogleDate(event.startDate, event, false)}/${formatGoogleDate(event.endDate, event, true)}`
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates,
  })
  if (event.description) params.set('details', event.description)
  if (event.location) params.set('location', event.location)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/** "YYYY-MM-DD" + optional "HH:MM" times → an event for buildGoogleCalendarUrl */
export function itineraryItemToEvent(args: {
  id: string
  title: string
  date: string
  startTime?: string | null
  endTime?: string | null
  durationMinutes?: number | null
  description?: string | null
}): CalendarEventInput {
  const day = args.date.slice(0, 10)
  const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/
  if (!args.startTime || !HHMM.test(args.startTime)) {
    const d = new Date(`${day}T00:00:00Z`)
    return { id: args.id, title: args.title, description: args.description, startDate: d, endDate: d, allDay: true }
  }
  const start = new Date(`${day}T${args.startTime}:00Z`)
  let end: Date
  if (args.endTime && HHMM.test(args.endTime) && args.endTime > args.startTime) {
    end = new Date(`${day}T${args.endTime}:00Z`)
  } else {
    end = new Date(start.getTime() + (args.durationMinutes && args.durationMinutes > 0 ? args.durationMinutes : 60) * 60_000)
  }
  return { id: args.id, title: args.title, description: args.description, startDate: start, endDate: end, floating: true }
}
