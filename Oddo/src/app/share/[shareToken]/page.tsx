'use client'

// ============================================================
// Public Share Itinerary Page
// Route: /share/[shareToken]
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState } from 'react'
import { useParams } from 'next/navigation'
import useSWR from 'swr'
import Link from 'next/link'
import {
  Calendar as CalendarIcon,
  MapPin,
  Clock,
  Share2,
  Copy,
  Check,
  Compass,
  Sparkles,
  Plane,
  Layers,
  ArrowRight,
  ShieldCheck,
  Printer,
} from 'lucide-react'
import type { ApiResponse, PublicTripView } from '@/types'
import { TRIP_STATUS_COLORS, TRIP_STATUS_LABELS } from '@/types'
import { ItineraryView } from '@/components/itinerary/ItineraryView'
import { PrintableItinerary } from '@/components/itinerary/PrintableItinerary'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { computeTripStatus, formatDisplayDate, tripDurationDays } from '@/lib/utils/date'
import { printTripItinerary } from '@/lib/utils/print'

const fetchPublicTrip = async (url: string) => {
  const res = await fetch(url)
  const json: ApiResponse<PublicTripView> = await res.json()
  if (!res.ok || json.error || !json.data) {
    throw new Error(json.error || 'This share link is invalid or has expired.')
  }
  return json.data
}

export default function PublicSharePage() {
  const params = useParams()
  const shareToken = typeof params?.shareToken === 'string' ? params.shareToken : ''

  const { data, error, isLoading } = useSWR(
    shareToken ? `/api/share/${shareToken}` : null,
    fetchPublicTrip,
    { revalidateOnFocus: false }
  )

  const [isCopied, setIsCopied] = useState(false)

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2500)
    }
  }

  const handleShareTwitter = () => {
    if (!data?.trip) return
    const text = encodeURIComponent(`Check out this travel itinerary: ${data.trip.title} on GlobeTrotter!`)
    const url = encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank')
  }

  const handleShareWhatsApp = () => {
    if (!data?.trip) return
    const text = encodeURIComponent(`Check out this travel itinerary for ${data.trip.title}: ${typeof window !== 'undefined' ? window.location.href : ''}`)
    window.open(`https://wa.me/?text=${text}`, '_blank')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Spinner size="lg" label="Loading public trip adventure..." />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6 p-8 bg-white rounded-3xl border border-slate-200 shadow-xl">
          <div className="h-16 w-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
            <Compass className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-900">Itinerary Link Unavailable</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {error ? error.message : 'This shared itinerary link is invalid, expired, or has been revoked by the owner.'}
            </p>
          </div>

          <div className="pt-2">
            <Link href="/signup">
              <Button className="w-full font-bold shadow-md">
                <Sparkles className="h-4 w-4" />
                Plan Your Own Trip on GlobeTrotter
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const { trip, days } = data
  const effectiveStatus = computeTripStatus(trip.startDate, trip.endDate, trip.status)
  const displayTrip = { ...trip, status: effectiveStatus }
  const duration = tripDurationDays(trip.startDate, trip.endDate)
  const distinctCities = Array.from(
    new Set(days.filter((d) => d.city?.name).map((d) => `${d.city?.name}, ${d.city?.country}`))
  )

  return (
    <>
      <PrintableItinerary
        trip={displayTrip}
        days={days}
        includePrivateNotes={false}
      />

      <div className="min-h-screen bg-slate-50 text-slate-900 print:hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 font-black text-xl text-primary-600">
            <Compass className="h-6 w-6" />
            <span>GlobeTrotter</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => printTripItinerary(trip.title)}
              className="text-xs font-semibold px-3 h-8"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export PDF</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyLink}
              className="text-xs font-semibold px-3 h-8"
            >
              {isCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Share</span>
                </>
              )}
            </Button>

            <Link href="/signup">
              <Button size="sm" className="text-xs font-bold px-3.5 h-8">
                <span>Plan Your Trip</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-slate-950 via-primary-950 to-slate-900 text-white py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-primary-500/20 text-primary-300 border border-primary-500/30 text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-primary-400" />
              Shared Public Itinerary
            </span>
            <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${TRIP_STATUS_COLORS[effectiveStatus]}`}>
              {TRIP_STATUS_LABELS[effectiveStatus]}
            </span>
            <span className="bg-white/10 text-white/90 text-xs font-semibold px-3 py-1 rounded-full border border-white/10">
              {duration} Days Trip
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
            {trip.title}
          </h1>

          {trip.description && (
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-3xl">
              {trip.description}
            </p>
          )}

          {/* Metadata Row */}
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-300 pt-2 font-medium">
            <div className="flex items-center gap-2 bg-white/5 px-3.5 py-2 rounded-xl border border-white/10">
              <CalendarIcon className="h-4 w-4 text-primary-400" />
              <span>
                {formatDisplayDate(trip.startDate)} – {formatDisplayDate(trip.endDate)}
              </span>
            </div>

            {distinctCities.length > 0 && (
              <div className="flex items-center gap-2 bg-white/5 px-3.5 py-2 rounded-xl border border-white/10">
                <MapPin className="h-4 w-4 text-amber-400" />
                <span>{distinctCities.join(' • ')}</span>
              </div>
            )}

            {trip.owner?.fullName && (
              <div className="flex items-center gap-2 bg-white/5 px-3.5 py-2 rounded-xl border border-white/10">
                <div className="h-5 w-5 rounded-full bg-primary-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {trip.owner.fullName.charAt(0)}
                </div>
                <span>Curated by {trip.owner.fullName}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* Share & Social Row */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Share this Travel Plan</h3>
              <p className="text-xs text-slate-500">Send to friends, family, or fellow travel companions.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => printTripItinerary(trip.title)}
              className="text-xs font-semibold h-8 px-3"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / PDF</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyLink}
              className="text-xs font-semibold h-8 px-3"
            >
              {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{isCopied ? 'Copied' : 'Copy Link'}</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleShareWhatsApp}
              className="text-xs font-semibold h-8 px-3 text-emerald-700 hover:bg-emerald-50"
            >
              <span>WhatsApp</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleShareTwitter}
              className="text-xs font-semibold h-8 px-3 text-sky-700 hover:bg-sky-50"
            >
              <span>X (Twitter)</span>
            </Button>
          </div>
        </div>

        {/* Read-Only Itinerary View */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary-600" />
              <span>Full Daily Itinerary</span>
            </h2>
            <span className="text-xs text-slate-500 font-medium">
              {days.reduce((acc, d) => acc + d.items.length, 0)} Scheduled Activities
            </span>
          </div>

          <ItineraryView days={days} tripTitle={trip.title} readOnly />
        </div>

        {/* Bottom CTA Card */}
        <div className="rounded-3xl bg-gradient-to-r from-primary-600 via-primary-700 to-indigo-700 p-8 sm:p-10 text-white shadow-xl text-center space-y-4">
          <div className="inline-flex h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md items-center justify-center mx-auto text-white">
            <Sparkles className="h-6 w-6" />
          </div>

          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Inspired by this itinerary?
          </h3>

          <p className="text-sm sm:text-base text-primary-100 max-w-xl mx-auto leading-relaxed">
            Create your free account on GlobeTrotter to copy this trip, customize activities, track expenses, and build your dream adventure.
          </p>

          <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="lg" className="bg-white text-slate-900 hover:bg-slate-100 font-bold shadow-lg">
                <span>Start Planning Free</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        <p>© 2025 GlobeTrotter — Empowering Personalized Travel Planning</p>
      </footer>
      </div>
    </>
  )
}
