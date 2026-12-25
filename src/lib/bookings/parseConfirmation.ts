// ============================================================
// Confirmation-text parser (the one used by BookingsAndDocsHub's "Quick
// Import"). It grew out of the hub's original regex: same confirmation-code
// idea, now also guessing type, provider, dates and location.
// Pure function, no I/O: the pasted text is never stored or logged anywhere.
// Everything is a best guess for the user to check; missing fields are null.
// ============================================================

import type { BookingType } from '@/types'

export const MAX_CONFIRMATION_TEXT = 20_000

export interface ParsedConfirmation {
  type: BookingType
  title: string | null
  provider: string | null
  confirmationNumber: string | null
  /** "YYYY-MM-DDTHH:mm" (what <input type="datetime-local"> uses) */
  startDateTime: string | null
  endDateTime: string | null
  location: string | null
  /** Which fields were actually found in the text (the rest are blank guesses) */
  found: Array<'type' | 'title' | 'provider' | 'confirmationNumber' | 'startDateTime' | 'endDateTime' | 'location'>
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const pad = (n: number) => String(n).padStart(2, '0')

function validDate(y: number, m: number, d: number): string | null {
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null
}

const monthNo = (s: string) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1

const TIME = String.raw`(\d{1,2})[:.](\d{2})\s?([ap]\.?m\.?)?`

/** Dates in the text, in order of appearance, each with the time that follows it (if any). */
function findDateTimes(text: string): string[] {
  const hits: Array<{ index: number; date: string; end: number }> = []
  const add = (index: number, len: number, date: string | null) => {
    if (date) hits.push({ index, date, end: index + len })
  }
  let m: RegExpExecArray | null
  const iso = /\b(\d{4})-(\d{2})-(\d{2})\b/g
  while ((m = iso.exec(text))) add(m.index, m[0].length, validDate(+m[1], +m[2], +m[3]))
  // 12 Jun 2027 / 12 June, 2027
  const dmy = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})\b/g
  while ((m = dmy.exec(text))) if (monthNo(m[2]) > 0) add(m.index, m[0].length, validDate(+m[3], monthNo(m[2]), +m[1]))
  // Jun 12, 2027 / June 12 2027
  const mdy = /\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/g
  while ((m = mdy.exec(text))) if (monthNo(m[1]) > 0) add(m.index, m[0].length, validDate(+m[3], monthNo(m[1]), +m[2]))

  hits.sort((a, b) => a.index - b.index)
  const out: string[] = []
  for (const h of hits) {
    const tail = text.slice(h.end, h.end + 40)
    const tm = new RegExp(String.raw`^[^\d\n]{0,20}?\b${TIME}`, 'i').exec(tail)
    let time = '00:00'
    if (tm) {
      let hh = +tm[1]
      const mm = +tm[2]
      const ap = tm[3]?.toLowerCase().replace(/\./g, '')
      if (ap === 'pm' && hh < 12) hh += 12
      if (ap === 'am' && hh === 12) hh = 0
      if (hh <= 23 && mm <= 59) time = `${pad(hh)}:${pad(mm)}`
    }
    const stamp = `${h.date}T${time}`
    if (!out.includes(stamp)) out.push(stamp)
  }
  return out
}

function detectType(lower: string): BookingType | null {
  const score = (words: RegExp) => (lower.match(words) ?? []).length
  const scores: Array<[BookingType, number]> = [
    ['FLIGHT', score(/\b(flight|boarding|airline|airways|airport|departure|gate|pnr|e-?ticket)\b/g)],
    ['HOTEL', score(/\b(hotel|check-?in|check-?out|room|nights?|resort|guests?|stay)\b/g)],
    ['CAR_RENTAL', score(/\b(car rental|rental car|pick-?up|drop-?off|vehicle|rent a car)\b/g)],
    ['TRAIN', score(/\b(train|railway|rail|coach|carriage|platform)\b/g)],
  ]
  scores.sort((a, b) => b[1] - a[1])
  return scores[0][1] > 0 ? scores[0][0] : null
}

const LABEL = (names: string) => new RegExp(String.raw`^\s*(?:${names})\s*[:\-]\s*(.{1,200}?)\s*$`, 'im')

export function parseConfirmationText(input: string): ParsedConfirmation {
  const text = input.slice(0, MAX_CONFIRMATION_TEXT).replace(/\r\n?/g, '\n')
  const found: ParsedConfirmation['found'] = []

  // Confirmation code: the label is case-insensitive, the code itself must be typed in capitals/digits
  let confirmationNumber: string | null = null
  const label = /\b(?:PNR|confirmation(?:\s+(?:number|code|no\.?|#))?|booking\s+(?:ref(?:erence)?|number|code|id)|reservation\s+(?:number|code|id)|ref(?:erence)?)\b[\s:#.-]{0,6}([A-Za-z0-9]{5,12})\b/gi
  for (let m = label.exec(text); m; m = label.exec(text)) {
    if (/^[A-Z0-9]{5,10}$/.test(m[1]) && /[0-9]|^[A-Z]{6}$/.test(m[1])) {
      confirmationNumber = m[1]
      break
    }
  }
  if (confirmationNumber) found.push('confirmationNumber')

  const detected = detectType(text.toLowerCase())
  if (detected) found.push('type')

  const providerMatch = LABEL('airline|carrier|hotel|property|provider|company|operator|rental company|booked with').exec(text)
  const provider = providerMatch?.[1] ?? null
  if (provider) found.push('provider')

  const locationMatch = LABEL('location|address|terminal|pick-?up location|departure from|from|where').exec(text)
  const location = locationMatch?.[1]?.slice(0, 300) ?? null
  if (location) found.push('location')

  const titleMatch = LABEL('title|flight|hotel|property|booking|reservation').exec(text)
  const firstLine = text.split('\n').map((l) => l.trim()).find((l) => l.length > 2)
  const title = (titleMatch?.[1] ?? firstLine ?? null)?.slice(0, 200) ?? null
  if (title) found.push('title')

  const stamps = findDateTimes(text)
  const startDateTime = stamps[0] ?? null
  const endDateTime = stamps[1] ?? null
  if (startDateTime) found.push('startDateTime')
  if (endDateTime) found.push('endDateTime')

  return { type: detected ?? 'OTHER', title, provider, confirmationNumber, startDateTime, endDateTime, location, found }
}
