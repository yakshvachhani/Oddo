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
import { ArrowLeft, CalendarDays, CalendarPlus, Clock, Download } from 'lucide-react'
import type { ApiResponse, Trip } from '@/types'
import { TripCalendar } from '@/features/calendar/components/TripCalendar'
import { TimelineView } from '@/features/calendar/components/TimelineView'
import { TripHubNav } from '@/features/trips/components/TripHubNav'
import { Button } from '@/components/ui/Button'
import { generateIcsContent, downloadIcsFile, buildGoogleCalendarUrl } from '@/lib/utils/calendarExport'
import { useItinerary } from '@/hooks/useItinerary'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { TripLiveProvider, TripLiveBar } from '@/components/trips/TripLive'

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
    <TripLiveProvider tripId={tripId}>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <Link
          href={`/trips/${tripId}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-[#14243A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Trip Overview</span>
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#14243A] text-[#C6A66B] flex items-center justify-center shrink-0">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#14243A]">
              {trip.title} — Calendar & Timeline
            </h1>
            <p className="text-sm text-muted mt-0.5">
              View your travel dates on a monthly calendar grid and browse a connected chronological timeline.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
        <a
          href={buildGoogleCalendarUrl({
            id: trip.id,
            title: trip.title,
            description: trip.description,
            allDay: true,
            startDate: new Date(`${trip.startDate}T00:00:00Z`),
            endDate: new Date(`${trip.endDate}T00:00:00Z`),
          })}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-[#EAE5DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#14243A] hover:bg-[#F8F6F1]"
        >
          <CalendarPlus className="h-4 w-4 text-[#C6A66B]" />
          <span>Add trip to Google Calendar</span>
        </a>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            const events = days.map((d) => ({
              id: d.id,
              title: `${trip.title} — Day ${d.dayNumber}`,
              description: d.notes || `${d.items.length} planned activities`,
              startDate: new Date(d.date),
              endDate: new Date(new Date(d.date).getTime() + 60 * 60 * 1000),
            }))
            const ics = generateIcsContent(trip.title, events)
            downloadIcsFile(`${trip.title.toLowerCase().replace(/\s+/g, '-')}.ics`, ics)
          }}
        >
          <Download className="h-4 w-4 text-[#C6A66B]" />
          <span>Export .ics</span>
        </Button>
        </div>
      </div>

      <TripHubNav tripId={trip.id} activeTab="calendar" role={trip.myRole} />

      <TripCalendar
        days={days}
        startDate={trip.startDate}
        endDate={trip.endDate}
        currency={trip.currency}
        onSelectDay={(dayNum) => {
          setSelectedDayNumber(dayNum)
          const el = document.getElementById(`timeline-day-${dayNum}`)
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }}
      />

      <div className="space-y-4">
        <h2 className="font-serif text-lg font-semibold text-[#14243A] flex items-center gap-2">
          <Clock className="h-5 w-5 text-[#14243A]" />
          <span>Chronological Schedule</span>
        </h2>
        <TimelineView
          days={days}
          currency={trip.currency}
          selectedDayNumber={selectedDayNumber}
        />
      </div>
    </div>
    </TripLiveProvider>
  )
}
