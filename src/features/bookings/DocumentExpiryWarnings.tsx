'use client'

import React from 'react'
import useSWR from 'swr'
import { AlertTriangle } from 'lucide-react'
import type { Trip, TripDocument } from '@/types'
import { apiClient } from '@/lib/api/client'
import { getExpiryProblem, type ExpiryProblem } from '@/lib/trips/documentExpiry'
import { localNow } from '@/lib/trips/today'
import { formatDisplayDate } from '@/lib/utils/date'

const describe: Record<ExpiryProblem, (date: string) => string> = {
  expired: (date) => `expired on ${date}.`,
  'before-trip-ends': (date) => `expires on ${date}, before this trip ends.`,
  'within-6-months': (date) => `expires on ${date}, within 6 months after this trip.`,
}

/** Passport and visa warnings. The API only ever returns the signed-in user's own documents. */
export function DocumentExpiryWarnings({ trip }: { trip: Pick<Trip, 'id' | 'endDate'> }) {
  const { data } = useSWR(`/api/trips/${trip.id}/documents`, (url: string) =>
    apiClient<{ documents: TripDocument[] }>(url)
  )
  const today = localNow(new Date()).date
  const problems = (data?.documents ?? []).flatMap((document) => {
    const problem = getExpiryProblem(document, trip.endDate, today)
    return problem ? [{ document, problem }] : []
  })
  if (problems.length === 0) return null

  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 space-y-2">
        <ul className="space-y-1">
          {problems.map(({ document, problem }) => (
            <li key={document.id} className="break-words">
              <span className="font-semibold">
                {document.category === 'VISA' ? 'Visa' : 'Passport'} “{document.title}”
              </span>{' '}
              {describe[problem](formatDisplayDate(document.expiryDate!.slice(0, 10)))}
            </li>
          ))}
        </ul>
        <p>
          Entry rules differ by country. Check the official government website of each country you will visit. Only you
          can see this warning.
        </p>
      </div>
    </div>
  )
}
