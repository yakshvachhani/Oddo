'use client'

import React, { useState } from 'react'
import { useParams } from 'next/navigation'
import useSWR from 'swr'
import Link from 'next/link'
import { ArrowLeft, Layers } from 'lucide-react'
import type { ApiResponse, Trip } from '@/types'
import { ItineraryBuilder } from '@/features/itinerary/components/ItineraryBuilder'
import { TripHubNav } from '@/features/trips/components/TripHubNav'
import { InteractiveTripMap } from '@/features/maps/InteractiveTripMap'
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

export default function TripItineraryPage() {
  const params = useParams()
  const tripId = typeof params?.tripId === 'string' ? params.tripId : ''
  const [highlightedActivityId, setHighlightedActivityId] = useState<string | null>(null)

  const { data: trip, error, isLoading, mutate } = useSWR(
    tripId ? `/api/trips/${tripId}` : null,
    fetchTrip
  )

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Spinner size="lg" label="Loading itinerary..." />
      </div>
    )
  }

  if (error || !trip) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <ErrorState
          title="Trip Not Found"
          description={error ? error.message : 'Could not load trip itinerary.'}
          retry={() => mutate()}
        />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href={`/trips/${tripId}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#77808C] hover:text-[#14243A] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Trip Overview</span>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-[#14243A] text-[#C6A66B] flex items-center justify-center">
          <Layers className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#14243A]">
            {trip.title}
          </h1>
          <p className="text-xs text-[#77808C] mt-0.5">
            Organize daily activities, timings, and routes alongside your interactive map.
          </p>
        </div>
      </div>

      {/* Unified Trip Hub Tabs */}
      <TripHubNav tripId={trip.id} activeTab="itinerary" />

      {/* Editorial Split-Screen: Itinerary Left, Sticky Map Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <ItineraryBuilder tripId={trip.id} currency={trip.currency} />
        </div>
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <div className="rounded-xl border border-[#EAE5DA] bg-white p-3 shadow-luxury">
            <div className="h-[420px] lg:h-[600px] w-full rounded-lg overflow-hidden">
              <InteractiveTripMap
                activities={[]}
                highlightedActivityId={highlightedActivityId}
                onSelectPin={(id) => setHighlightedActivityId(id)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
