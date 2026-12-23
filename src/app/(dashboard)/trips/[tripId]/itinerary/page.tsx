'use client'

// ============================================================
// Itinerary Dedicated Subpage
// Route: /trips/[tripId]/itinerary
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React from 'react'
import { useParams } from 'next/navigation'
import useSWR from 'swr'
import Link from 'next/link'
import { ArrowLeft, Layers } from 'lucide-react'
import type { ApiResponse, Trip } from '@/types'
import { ItineraryBuilder } from '@/components/itinerary/ItineraryBuilder'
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
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Trip Overview</span>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center font-bold">
          <Layers className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{trip.title} — Itinerary Builder</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Organize activities, set timings, assign destination cities, and manage daily plans.
          </p>
        </div>
      </div>

      <ItineraryBuilder tripId={trip.id} currency={trip.currency} />
    </div>
  )
}
