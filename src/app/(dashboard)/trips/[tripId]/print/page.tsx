'use client'

// ============================================================
// Printable itinerary — /trips/[tripId]/print
// Use the browser's Print → "Save as PDF". No service involved.
// Content comes from /api/trips/[tripId]/print (an explicit allow-list that
// follows the caller's role); the app chrome is hidden when printing.
// ============================================================

import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import useSWR from 'swr'
import Link from 'next/link'
import { ArrowLeft, Printer } from 'lucide-react'
import type { ApiResponse } from '@/types'
import type { PrintableTrip } from '@/app/api/trips/[tripId]/print/route'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { formatDisplayDate, formatLongDate, formatTimeRange } from '@/lib/utils/date'
import { formatAmount } from '@/lib/utils/budget'
import {
  clearAllOffline, findOfflineTripForDevice, removeOfflineTripForDevice, type SavedTrip,
} from '@/lib/offline/offlineStore'
import { refreshOfflineTrip } from '@/lib/offline/sync'
import { enableOfflineShell } from '@/lib/offline/enable'
import { removeOfflineTrip } from '@/lib/offline/offlineStore'

class LoadError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message)
  }
}

// A network failure (no status) is what triggers the offline copy; a 401/403/404 never does.
const fetcher = async (url: string) => {
  const res = await fetch(url)
  const json: ApiResponse<PrintableTrip> = await res.json().catch(() => ({ data: null, error: 'Failed to load the itinerary' }))
  if (!res.ok || json.error || !json.data) throw new LoadError(json.error || 'Failed to load the itinerary', res.status)
  return json.data
}

const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ')

function when(iso: string) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: iso.includes('T') ? 'short' : undefined })
}

export default function PrintTripPage() {
  const params = useParams()
  const tripId = typeof params?.tripId === 'string' ? params.tripId : ''
  const { data: live, error, isLoading, mutate } = useSWR(tripId ? `/api/trips/${tripId}/print` : null, fetcher, {
    shouldRetryOnError: false,
  })

  // Offline copy (opt-in, this device only, read-only, no booking codes)
  const [saved, setSaved] = useState<SavedTrip | null>(null)
  const [offlineBusy, setOfflineBusy] = useState(false)
  const [offlineNote, setOfflineNote] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  useEffect(() => {
    if (!tripId) return
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) setSaved(findOfflineTripForDevice(tripId))
    })
    fetch('/api/users/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled) setUserId(j?.data?.id ?? null)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [tripId, live])

  const status = error instanceof LoadError ? error.status : undefined
  // The server told us this user can't see the trip any more: forget the copy
  useEffect(() => {
    let cancelled = false
    if (status === 403 || status === 404) {
      removeOfflineTripForDevice(tripId)
      void Promise.resolve().then(() => {
        if (!cancelled) setSaved(null)
      })
    } else if (status === 401) {
      void clearAllOffline()
      void Promise.resolve().then(() => {
        if (!cancelled) setSaved(null)
      })
    }
    return () => {
      cancelled = true
    }
  }, [status, tripId])
  const offline = Boolean(error) && status === undefined && saved !== null
  const data = offline ? saved!.data : live

  const saveOffline = async () => {
    if (!userId) return
    setOfflineBusy(true)
    setOfflineNote(null)
    const result = await refreshOfflineTrip(userId, tripId)
    if (result === 'saved') {
      const ok = await enableOfflineShell()
      setOfflineNote(ok ? 'Saved on this device.' : 'Saved the data, but this browser could not keep the page itself for offline use.')
      setSaved(findOfflineTripForDevice(tripId))
    } else {
      setOfflineNote('Could not save right now. Check your connection and try again.')
    }
    setOfflineBusy(false)
  }
  const removeOffline = () => {
    if (userId) removeOfflineTrip(userId, tripId)
    removeOfflineTripForDevice(tripId)
    setSaved(null)
    setOfflineNote('Removed from this device.')
  }

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner size="lg" label="Preparing printable itinerary..." />
      </div>
    )
  }
  if (!data) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <ErrorState title="Trip Not Found" description={error ? error.message : 'Could not load the itinerary.'} retry={() => mutate()} />
      </div>
    )
  }

  const { trip, days, bookings, budget } = data
  const money = (v: string, cur = budget.currency) => formatAmount(v, cur)

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 print:p-0 print:max-w-none space-y-6 text-[#252A31]">
      <div className="flex items-center justify-between print:hidden">
        <Link href={`/trips/${tripId}`} className="inline-flex items-center gap-2 text-xs font-semibold text-[#77808C] hover:text-[#14243A]">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to trip</span>
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-[#14243A] px-3 py-2 text-xs font-bold text-white hover:bg-[#263F5B]"
        >
          <Printer className="h-4 w-4" />
          Print / Save as PDF
        </button>
      </div>
      {offline && (
        <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 print:hidden">
          You are offline. Showing the copy saved on this device on {new Date(saved!.savedAt).toLocaleString()} (read-only, no booking codes).
        </p>
      )}
      {!offline && live && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#EAE5DA] bg-white px-3 py-2 text-xs print:hidden">
          <span className="text-[#77808C]">
            {saved
              ? `Saved for offline use on this device (${new Date(saved.savedAt).toLocaleString()}). Removed automatically after 7 days, on logout, or if you lose access.`
              : 'Offline copy: read-only, saved only on this device, without booking codes.'}
          </span>
          <button type="button" onClick={saveOffline} disabled={offlineBusy || !userId} className="rounded-lg border border-[#EAE5DA] px-2.5 py-1 font-semibold text-[#14243A] hover:bg-[#F8F6F1] disabled:opacity-50">
            {offlineBusy ? 'Saving…' : saved ? 'Refresh offline copy' : 'Save for offline'}
          </button>
          {saved && (
            <button type="button" onClick={removeOffline} className="rounded-lg px-2.5 py-1 font-semibold text-red-700 hover:bg-red-50">
              Remove from this device
            </button>
          )}
          {offlineNote && <span role="status" className="text-[#4D5D4C]">{offlineNote}</span>}
        </div>
      )}
      <p className="text-[11px] text-[#77808C] print:hidden">
        In the print dialog choose <strong>Save as PDF</strong> as the destination.
        {(trip.myRole === 'VIEWER' || offline) && ' Booking confirmation codes are not shown here.'}
      </p>

      <header className="border-b border-[#EAE5DA] pb-4">
        <h1 className="font-serif text-3xl font-semibold text-[#14243A]">{trip.title}</h1>
        <p className="text-sm text-[#77808C]">
          {formatDisplayDate(trip.startDate)} – {formatDisplayDate(trip.endDate)} · {days.length} day{days.length === 1 ? '' : 's'}
        </p>
        {trip.description && <p className="mt-2 text-sm">{trip.description}</p>}
      </header>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#14243A]">Itinerary</h2>
        {days.map((day) => (
          <div key={day.dayNumber} className="break-inside-avoid">
            <h3 className="text-sm font-bold text-[#14243A] border-b border-[#EAE5DA] pb-1">
              Day {day.dayNumber} · {formatLongDate(day.date)}
              {day.city ? ` · ${day.city}` : ''}
            </h3>
            {day.items.length === 0 ? (
              <p className="mt-1 text-xs text-[#77808C]">Nothing planned.</p>
            ) : (
              <ul className="mt-1 space-y-1.5">
                {day.items.map((item, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="w-28 shrink-0 text-xs text-[#77808C]">{formatTimeRange(item.startTime, item.endTime)}</span>
                    <span className="flex-1">
                      <span className="font-semibold">{item.title}</span>
                      <span className="text-xs text-[#77808C]"> · {label(item.category)}</span>
                      {item.description && <span className="block text-xs text-[#77808C]">{item.description}</span>}
                    </span>
                    {item.estimatedCost && Number(item.estimatedCost) > 0 && (
                      <span className="text-xs font-semibold">{money(item.estimatedCost, item.currency)}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>

      {bookings.length > 0 && (
        <section className="space-y-2 break-inside-avoid">
          <h2 className="text-lg font-bold text-[#14243A]">Bookings</h2>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-left text-[#77808C] border-b border-[#EAE5DA]">
                <th className="py-1 pr-2">Booking</th>
                <th className="py-1 pr-2">When</th>
                <th className="py-1 pr-2">Where</th>
                {trip.myRole !== 'VIEWER' && !offline && <th className="py-1">Confirmation</th>}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b, i) => (
                <tr key={i} className="border-b border-[#EAE5DA] align-top">
                  <td className="py-1 pr-2">
                    <span className="font-semibold">{b.title}</span>
                    <span className="block text-[#77808C]">{label(b.type)}{b.provider ? ` · ${b.provider}` : ''}</span>
                  </td>
                  <td className="py-1 pr-2">{when(b.startDateTime)}{b.endDateTime ? ` → ${when(b.endDateTime)}` : ''}</td>
                  <td className="py-1 pr-2">{b.location ?? ''}</td>
                  {trip.myRole !== 'VIEWER' && !offline && <td className="py-1 font-mono">{b.confirmationNumber ?? ''}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="space-y-2 break-inside-avoid">
        <h2 className="text-lg font-bold text-[#14243A]">Budget summary</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm max-w-md">
          {budget.totalBudget && (<><dt className="text-[#77808C]">Total budget</dt><dd className="text-right font-semibold">{money(budget.totalBudget)}</dd></>)}
          <dt className="text-[#77808C]">Planned spend</dt><dd className="text-right font-semibold">{money(budget.totalEstimated)}</dd>
          <dt className="text-[#77808C]">Paid so far</dt><dd className="text-right font-semibold">{money(budget.totalPaid)}</dd>
          {budget.remaining !== null && (<><dt className="text-[#77808C]">Remaining</dt><dd className="text-right font-semibold">{money(budget.remaining)}</dd></>)}
        </dl>
        <table className="w-full max-w-md text-xs border-collapse">
          <tbody>
            {Object.entries(budget.byCategory).filter(([, v]) => Number(v) > 0).map(([cat, v]) => (
              <tr key={cat} className="border-b border-[#EAE5DA]">
                <td className="py-1">{label(cat)}</td>
                <td className="py-1 text-right">{money(v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
