import { addMonths } from 'date-fns'
import type { TripDocument } from '@/types'
import { format, isValid, parseISO } from '@/lib/utils/date'

export type ExpiryProblem = 'expired' | 'before-trip-ends' | 'within-6-months'

/**
 * Many countries want a passport to be valid for some months after the trip.
 * Only passports and visas are checked. Dates are "YYYY-MM-DD"; a document is
 * still valid on its expiry date.
 */
export function getExpiryProblem(
  document: Pick<TripDocument, 'category' | 'expiryDate'>,
  tripEnd: string,
  today: string
): ExpiryProblem | null {
  if (document.category !== 'PASSPORT' && document.category !== 'VISA') return null
  const expiry = document.expiryDate?.slice(0, 10)
  if (!expiry || !isValid(parseISO(expiry))) return null
  if (expiry < today) return 'expired'
  if (expiry < tripEnd) return 'before-trip-ends'
  if (expiry <= format(addMonths(parseISO(tripEnd), 6), 'yyyy-MM-dd')) return 'within-6-months'
  return null
}
