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
import { LegalLinks } from '@/components/layout/LegalLinks'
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
  ExternalLink,
  ShieldCheck,
  Printer,
} from 'lucide-react'
import type { ApiResponse, PublicTripView } from '@/types'
import { ItineraryView } from '@/features/itinerary/components/ItineraryView'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { formatDisplayDate, tripDurationDays } from '@/lib/utils/date'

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
    const text = encodeURIComponent(`Check out this travel itinerary: ${data.trip.title} on Tripweave!`)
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
      <div className="min-h-screen bg-[#F8F6F1] flex flex-col items-center justify-center p-4">
        <Spinner size="lg" label="Loading public trip adventure..." />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#F8F6F1] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6 p-8 bg-white rounded-3xl border border-[#EAE5DA] shadow-xl">
          <div className="h-16 w-16 bg-[#C6A66B]/15 text-[#A8894F] rounded-2xl flex items-center justify-center mx-auto shrink-0">
            <Compass className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-2xl font-semibold text-[#14243A]">Itinerary Link Unavailable</h1>
            <p className="text-sm text-muted leading-relaxed">
              {error ? error.message : 'This shared itinerary link is invalid, expired, or has been revoked by the owner.'}
            </p>
          </div>

          <div className="pt-2">
            <Link href="/signup">
              <Button className="w-full font-bold shadow-md">
                <Sparkles className="h-4 w-4" />
                Plan Your Own Trip on Tripweave
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const { trip, days } = data
  const duration = tripDurationDays(trip.startDate, trip.endDate)
  const distinctCities = Array.from(
    new Set(days.filter((d) => d.city?.name).map((d) => `${d.city?.name}, ${d.city?.country}`))
  )

  return (
    <div className="share-page min-h-screen bg-[#F8F6F1] text-[#14243A]">
      {/* Top Navbar */}
      <header className="print:hidden sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#EAE5DA] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2 font-black text-lg sm:text-xl text-[#14243A]">
            <Compass className="h-6 w-6" />
            <span>Tripweave</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyLink}
              className="text-xs font-semibold px-3 h-8"
            >
              {isCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-sage-ink" />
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
                <span>
                  Plan<span className="hidden sm:inline"> Your Trip</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-slate-950 via-primary-950 to-slate-900 text-white py-12 sm:py-16 print:py-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-[#263F5B]/20 text-primary-300 border border-[#263F5B]/30 text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-primary-400" />
              Shared Public Itinerary
            </span>
            <span className="bg-white/10 text-white/90 text-xs font-semibold px-3 py-1 rounded-full border border-white/10">
              {duration} Days Trip
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-tight">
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
                <div className="h-5 w-5 rounded-full bg-[#14243A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {trip.owner.fullName.charAt(0)}
                </div>
                <span>Curated by {trip.owner.fullName}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 print:py-4 print:space-y-4">
        {/* Share & Social Row */}
        <div className="print:hidden bg-white p-5 rounded-2xl border border-[#EAE5DA]/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#F8F6F1] text-[#14243A] flex items-center justify-center shrink-0">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#14243A]">Share this Travel Plan</h3>
              <p className="text-sm text-muted">Send to friends, family, or fellow travel companions.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyLink}
              className="text-xs font-semibold h-8 px-3"
            >
              {isCopied ? <Check className="h-3.5 w-3.5 text-sage-ink" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{isCopied ? 'Copied' : 'Copy Link'}</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleShareWhatsApp}
              className="text-xs font-semibold h-8 px-3 text-[#4D5D4C] hover:bg-[#879786]/15"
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
            <Button
              variant="secondary"
              size="sm"
              onClick={() => window.print()}
              className="text-xs font-semibold h-8 px-3"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / PDF</span>
            </Button>
          </div>
        </div>

        {/* Read-Only Itinerary View */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#14243A] flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#14243A]" />
              <span>Full Daily Itinerary</span>
            </h2>
            <span className="text-xs text-muted font-medium">
              {days.reduce((acc, d) => acc + d.items.length, 0)} Scheduled Activities
            </span>
          </div>

          <ItineraryView days={days} tripTitle={trip.title} readOnly />
        </div>

        {/* Bottom CTA Card */}
        <div className="print:hidden rounded-3xl bg-gradient-to-r from-primary-600 via-primary-700 to-indigo-700 p-8 sm:p-10 text-white shadow-xl text-center space-y-4">
          <div className="inline-flex h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md items-center justify-center mx-auto text-white shrink-0">
            <Sparkles className="h-6 w-6" />
          </div>

          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Inspired by this itinerary?
          </h3>

          <p className="text-sm sm:text-base text-primary-100 max-w-xl mx-auto leading-relaxed">
            Create your free account on Tripweave to copy this trip, customize activities, track expenses, and build your dream adventure.
          </p>

          <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="lg" className="bg-white text-[#14243A] hover:bg-[#F1EDE4] font-bold shadow-lg">
                <span>Start Planning Free</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="print:hidden border-t border-[#EAE5DA] bg-white py-8 text-center text-xs text-muted">
        <p>© 2025 Tripweave — Empowering Personalized Travel Planning</p>
        <LegalLinks className="mt-2" />
      </footer>
    </div>
  )
}
