'use client'

// ============================================================
// Calendar Dedicated Subpage
// Route: /trips/[tripId]/calendar
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState } from 'react'
import { useParams } from 'next/navigation'
import useSWR from 'swr'
import Link from 'next/link'
import { ArrowLeft, CalendarDays, Clock } from 'lucide-react'
import type { ApiResponse, Trip } from '@/types'
import { TripCalendar } from '@/components/calendar/TripCalendar'
import { TimelineView } from '@/components/calendar/TimelineView'
import { useItinerary } from '@/hooks/useItinerary'
import { useTripWeather } from '@/hooks/useWeather'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'

const fetchTrip = async (url: string) => {
  const res = await fetch(url)
  const json: ApiResponse<Trip> = await res.json()
  if (!res.ok || json.error) {
    throw new Error(json.error || 'Failed to load trip')
  }
  return json.data
}

export default function TripCalendarPage() {
  const params = useParams()
  const tripId = typeof params?.tripId === 'string' ? params.tripId : ''

  const { data: trip, error, isLoading, mutate } = useSWR(
    tripId ? `/api/trips/${tripId}` : null,
    fetchTrip
  )

  const { days, isLoading: isItineraryLoading } = useItinerary(tripId)
  const { weatherByDayId } = useTripWeather(tripId)
  const [selectedDayNumber, setSelectedDayNumber] = useState<number | null>(null)

  if (isLoading || isItineraryLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Spinner size="lg" label="Loading calendar..." />
      </div>
    )
  }

  if (error || !trip) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <ErrorState
          title="Trip Not Found"
          description={error ? error.message : 'Could not load calendar data.'}
          retry={() => mutate()}
        />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <Link
          href={`/trips/${tripId}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Trip Overview</span>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
          <CalendarDays className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{trip.title} — Calendar & Timeline</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View your travel dates on a monthly calendar grid and browse a connected chronological timeline.
          </p>
        </div>
      </div>

      <TripCalendar
        days={days}
        startDate={trip.startDate}
        endDate={trip.endDate}
        currency={trip.currency}
        weatherByDayId={weatherByDayId}
        onSelectDay={(dayNum) => {
          setSelectedDayNumber(dayNum)
          const el = document.getElementById(`timeline-day-${dayNum}`)
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }}
      />

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary-600" />
          <span>Chronological Schedule</span>
        </h2>
        <TimelineView
          days={days}
          currency={trip.currency}
          weatherByDayId={weatherByDayId}
          selectedDayNumber={selectedDayNumber}
        />
      </div>
    </div>
  )
}
