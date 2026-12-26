'use client'

import React from 'react'
import Link from 'next/link'
import {
  Compass,
  Plus,
  Calendar,
  MapPin,
  Sparkles,
  ArrowRight,
  Plane,
  Clock,
  CheckCircle2,
  Bookmark,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useProfile } from '@/hooks/useProfile'
import { useTrips } from '@/hooks/useTrips'
import { useSavedDestinations } from '@/hooks/useSavedDestinations'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDisplayDate, tripDurationDays } from '@/lib/utils/date'
import { formatAmount } from '@/lib/utils/budget'

export default function DashboardPage() {
  const { user } = useAuth()
  const { profile } = useProfile()
  const { trips, isLoading: isLoadingTrips } = useTrips()
  const { savedDestinations } = useSavedDestinations()

  const displayName = profile?.fullName || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Traveler'

  const totalTrips = trips.length
  const upcomingTrips = trips.filter((t) => t.status === 'PLANNED' || t.status === 'ONGOING')
  const completedTrips = trips.filter((t) => t.status === 'COMPLETED').length
  const recentTrips = trips.slice(0, 3)

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {/* Welcome Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#14243A] text-white p-8 sm:p-12 shadow-luxury border border-[#263F5B]">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#263F5B] border border-[#C6A66B]/30 text-[#C6A66B] text-xs font-medium tracking-wide">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Welcome back to GlobeTrotter</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-white">
            Ready for your next journey, {displayName}?
          </h1>

          <p className="text-sm sm:text-base text-[#F8F6F1]/80 leading-relaxed max-w-xl">
            Curate day-by-day itineraries, oversee your travel budget, and discover remarkable destinations around the world.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link href="/trips/new">
              <Button size="md" variant="accent" className="font-semibold">
                <Plus className="h-4 w-4" />
                <span>Start New Trip</span>
              </Button>
            </Link>
            <Link href="/discover">
              <Button size="md" variant="ghost" className="text-white hover:bg-[#263F5B] font-medium border border-[#F8F6F1]/20">
                <Compass className="h-4 w-4 text-[#C6A66B]" />
                <span>Explore Cities</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Subtle decorative compass watermark */}
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 opacity-[0.06] pointer-events-none">
          <Compass className="w-80 h-80 text-[#C6A66B]" />
        </div>
      </section>

      {/* Quick Stats Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-4 sm:p-6 rounded-xl border border-[#EAE5DA] shadow-luxury flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="h-12 w-12 rounded-xl bg-[#14243A]/5 text-[#14243A] flex items-center justify-center shrink-0">
            <Plane className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider">Total Trips</p>
            <p className="text-2xl font-semibold text-[#14243A] mt-0.5">{totalTrips}</p>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-xl border border-[#EAE5DA] shadow-luxury flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="h-12 w-12 rounded-xl bg-[#879786]/15 text-sage-ink flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider">Active & Upcoming</p>
            <p className="text-2xl font-semibold text-[#14243A] mt-0.5">{upcomingTrips.length}</p>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-xl border border-[#EAE5DA] shadow-luxury flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="h-12 w-12 rounded-xl bg-[#263F5B]/10 text-[#263F5B] flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider">Completed</p>
            <p className="text-2xl font-semibold text-[#14243A] mt-0.5">{completedTrips}</p>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-xl border border-[#EAE5DA] shadow-luxury flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="h-12 w-12 rounded-xl bg-[#C6A66B]/15 text-[#A8894F] flex items-center justify-center shrink-0">
            <Bookmark className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider">Saved Places</p>
            <p className="text-2xl font-semibold text-[#14243A] mt-0.5">{savedDestinations.length}</p>
          </div>
        </div>
      </section>

      {/* Recent Trips Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#14243A]">Your Recent Travel Plans</h2>
            <p className="text-sm text-muted mt-0.5">Quick access to manage and view itineraries</p>
          </div>
          <Link href="/trips" className="text-xs font-semibold text-[#263F5B] hover:text-[#14243A] flex items-center gap-1 transition-colors">
            <span>View All Trips</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoadingTrips ? (
          <div className="py-12 flex justify-center">
            <Spinner size="md" label="Loading your trips..." />
          </div>
        ) : trips.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#EAE5DA] p-8 text-center space-y-4 shadow-luxury">
            <EmptyState
              icon={<Plane className="h-8 w-8 text-[#263F5B]" />}
              title="No Trips Created Yet"
              description="Start personalizing your first travel adventure right now."
              action={
                <Link href="/trips/new">
                  <Button size="md" variant="primary">
                    <Plus className="h-4 w-4" />
                    Create Your First Trip
                  </Button>
                </Link>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentTrips.map((trip) => {
              const duration = tripDurationDays(trip.startDate, trip.endDate)
              return (
                <div
                  key={trip.id}
                  className="group bg-white rounded-xl border border-[#EAE5DA] shadow-luxury hover:shadow-luxury-hover transition-all flex flex-col overflow-hidden"
                >
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tripStatus={trip.status}>{trip.status}</Badge>
                        <span className="text-xs font-medium text-muted">
                          {duration} Days
                        </span>
                      </div>

                      <h3 className="text-lg font-semibold text-[#14243A] group-hover:text-[#263F5B] transition-colors line-clamp-2">
                        {trip.title}
                      </h3>

                      {trip.description && (
                        <p className="text-sm text-muted line-clamp-2 leading-relaxed">
                          {trip.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#EAE5DA] flex items-center justify-between text-xs text-muted font-medium">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#879786]" />
                        <span>{formatDisplayDate(trip.startDate)}</span>
                      </div>
                      {trip.totalBudget && (
                        <span className="font-semibold text-[#14243A]">
                          {formatAmount(trip.totalBudget, trip.currency)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Bottom Actions */}
                  <div className="bg-[#F8F6F1] px-6 py-3 border-t border-[#EAE5DA] flex items-center justify-between">
                    <Link
                      href={`/trips/${trip.id}/itinerary`}
                      className="text-xs font-semibold text-[#14243A] hover:text-[#263F5B] flex items-center gap-1"
                    >
                      <span>Open Itinerary</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#C6A66B]" />
                    </Link>
                    <Link
                      href={`/trips/${trip.id}/budget`}
                      className="inline-flex items-center text-xs font-medium text-muted hover:text-[#14243A]"
                    >
                      Budget
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Saved Destinations Showcase */}
      {savedDestinations.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#14243A]">Your Bookmarked Destinations</h2>
              <p className="text-sm text-muted mt-0.5">Cities saved for upcoming journeys</p>
            </div>
            <Link href="/discover" className="text-xs font-semibold text-[#263F5B] hover:text-[#14243A] flex items-center gap-1 transition-colors">
              <span>Explore More</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {savedDestinations.map((saved) => (
              <Link
                key={saved.id}
                href={`/discover/${saved.city.id}`}
                className="group bg-white rounded-xl border border-[#EAE5DA] p-3 shadow-luxury hover:shadow-luxury-hover transition-all text-center space-y-2 block"
              >
                {saved.city.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={saved.city.imageUrl}
                    alt={saved.city.name}
                    className="h-20 w-full object-cover rounded-lg group-hover:scale-[1.02] transition-transform"
                  />
                ) : (
                  <div className="h-20 w-full bg-[#F8F6F1] rounded-lg flex items-center justify-center text-[#263F5B]">
                    <MapPin className="h-6 w-6" />
                  </div>
                )}
                <div>
                  <h4 className="text-xs font-semibold text-[#14243A] truncate group-hover:text-[#263F5B]">
                    {saved.city.name}
                  </h4>
                  <p className="text-sm text-muted truncate">{saved.city.country}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
