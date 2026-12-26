'use client'

// ============================================================
// TodayView — what's on today, and the next booking
// Booking codes are never shown here, for any role.
// ============================================================

import React, { useEffect, useState } from 'react'
import useSWR from 'swr'
import { CalendarCheck, Clock, FileText, MapPin, Navigation } from 'lucide-react'
import type { ItineraryDay, Trip, TripBooking } from '@/types'
import { apiClient } from '@/lib/api/client'
import { Spinner } from '@/components/ui/Spinner'
import { DocumentExpiryWarnings } from '@/features/bookings/DocumentExpiryWarnings'
import { directionsUrl, getToday, isAppleMobile, localNow, nextBooking } from '@/lib/trips/today'
import { formatDateTime, formatDisplayDate, formatLongDate, formatTime, formatTimeRange } from '@/lib/utils/date'

interface TodayViewProps {
  trip: Pick<Trip, 'id' | 'startDate' | 'endDate'>
  days: ItineraryDay[]
  isLoading?: boolean
}

function DirectionsLink({ destination, label }: { destination: string; label: string }) {
  return (
    <a
      href={directionsUrl(destination, isAppleMobile(navigator))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Directions to ${label}`}
      className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg border border-sand bg-white px-4 text-sm font-semibold text-navy hover:bg-ivory"
    >
      <Navigation className="h-4 w-4" />
      Directions
    </a>
  )
}

export function TodayView({ trip, days, isLoading = false }: TodayViewProps) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const bookingsQuery = useSWR(`/api/trips/${trip.id}/bookings`, (url: string) =>
    apiClient<{ bookings: TripBooking[] }>(url)
  )

  if (isLoading) return <Spinner size="lg" label="Loading today's plan..." />

  const today = getToday(trip, days, now)
  const clock =
    today.phase === 'during' ? today.now : localNow(now, days.find((d) => d.city?.timezone)?.city?.timezone)
  const booking = today.phase === 'after' ? null : nextBooking(bookingsQuery.data?.bookings ?? [], clock)
  const items =
    today.phase === 'during' && today.day
      ? [...today.day.items].sort(
          (a, b) => (a.startTime ?? '99').localeCompare(b.startTime ?? '99') || a.sortOrder - b.sortOrder
        )
      : []

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-2xl border border-sand bg-white p-5 shadow-luxury">
        {today.phase === 'before' && (
          <>
            <h2 className="text-xl font-semibold text-navy">
              {today.daysUntil === 1 ? 'Your trip starts tomorrow' : `Your trip starts in ${today.daysUntil} days`}
            </h2>
            <p className="mt-1 text-sm text-muted">
              It begins on {formatDisplayDate(trip.startDate)}. Each day&apos;s plan will appear here during the trip.
            </p>
          </>
        )}
        {today.phase === 'after' && (
          <>
            <h2 className="text-xl font-semibold text-navy">This trip has ended</h2>
            <p className="mt-1 text-sm text-muted">
              It finished on {formatDisplayDate(trip.endDate)}. The full plan is still in the itinerary.
            </p>
          </>
        )}
        {today.phase === 'during' && (
          <>
            <h2 className="text-xl font-semibold text-navy">
              {today.day ? `Day ${today.day.dayNumber} · ` : ''}
              {formatLongDate(today.now.date)}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
              <Clock className="h-4 w-4" />
              <span>
                {formatTime(today.now.time)}{' '}
                {today.timezone ? `local time (${today.timezone.replace(/_/g, ' ')})` : 'on this device'}
              </span>
            </p>
            {today.day?.notes && <p className="mt-3 text-sm italic text-muted">{today.day.notes}</p>}
          </>
        )}
      </section>

      {today.phase !== 'after' && <DocumentExpiryWarnings trip={trip} />}

      {today.phase === 'during' && (
        <section className="rounded-2xl border border-sand bg-white p-5 shadow-luxury">
          <h3 className="flex items-center gap-2 text-base font-semibold text-navy">
            <CalendarCheck className="h-5 w-5" />
            Today&apos;s activities
          </h3>
          {items.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Nothing planned for today. Enjoy a free day.</p>
          ) : (
            <ul className="mt-2 divide-y divide-sand">
              {items.map((item) => {
                const isOver = item.endTime !== null && item.endTime <= today.now.time
                const isNow =
                  item.startTime !== null && item.endTime !== null && item.startTime <= today.now.time && !isOver
                return (
                  <li key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
                        {formatTimeRange(item.startTime, item.endTime)}
                        {isNow && (
                          <span className="rounded-full bg-navy px-2 py-0.5 text-xs font-semibold text-white">Now</span>
                        )}
                        {isOver && <span className="rounded-full bg-ivory px-2 py-0.5 text-xs font-semibold">Done</span>}
                      </p>
                      <p className="break-words font-semibold text-navy">{item.title}</p>
                      {item.notes && <p className="break-words text-sm text-muted">{item.notes}</p>}
                    </div>
                    {item.latitude !== null && item.longitude !== null && (
                      <div>
                        <DirectionsLink destination={`${item.latitude},${item.longitude}`} label={item.title} />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      {today.phase !== 'after' && (
        <section className="rounded-2xl border border-sand bg-white p-5 shadow-luxury">
          <h3 className="flex items-center gap-2 text-base font-semibold text-navy">
            <FileText className="h-5 w-5" />
            Next booking
          </h3>
          {bookingsQuery.isLoading ? (
            <Spinner size="sm" label="Loading bookings..." />
          ) : bookingsQuery.error ? (
            <p role="alert" className="mt-3 text-sm text-red-700">
              Could not load your bookings. Check your connection and try again.
            </p>
          ) : !booking ? (
            <p className="mt-3 text-sm text-muted">No upcoming bookings.</p>
          ) : (
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm text-muted">{formatDateTime(booking.startDateTime.slice(0, 16))}</p>
                <p className="break-words font-semibold text-navy">{booking.title}</p>
                {booking.provider && <p className="break-words text-sm text-muted">{booking.provider}</p>}
                <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="min-w-0 break-words">{booking.location || 'No address saved'}</span>
                </p>
              </div>
              {booking.location && (
                <div>
                  <DirectionsLink destination={booking.location} label={booking.title} />
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
