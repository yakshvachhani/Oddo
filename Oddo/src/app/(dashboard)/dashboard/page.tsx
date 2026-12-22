'use client'

// ============================================================
// Dashboard Home Page
// Route: /dashboard
// Owner: Dhanvi / Yaksh
// ============================================================

import React from 'react'
import Link from 'next/link'
import {
  Compass,
  Plus,
  Calendar,
  MapPin,
  TrendingUp,
  Globe,
  Sparkles,
  ArrowRight,
  Plane,
  Layers,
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
import { TRIP_STATUS_LABELS } from '@/types'

export default function DashboardPage() {
  const { user } = useAuth()
  const { profile } = useProfile()
  const { trips, isLoading: isLoadingTrips } = useTrips()
  const { savedDestinations, isLoading: isLoadingSaved } = useSavedDestinations()

  const displayName = profile?.fullName || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Traveler'

  // Computed metrics
  const totalTrips = trips.length
  const upcomingTrips = trips.filter((t) => t.status === 'PLANNED' || t.status === 'ONGOING')
  const completedTrips = trips.filter((t) => t.status === 'COMPLETED').length
  const recentTrips = trips.slice(0, 3)

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {/* Welcome Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary-900 via-primary-800 to-indigo-900 text-white p-8 sm:p-10 shadow-lg">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-primary-200 text-xs font-semibold backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Welcome back to GlobeTrotter</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
            Ready for your next journey, {displayName}?
          </h1>

          <p className="text-sm sm:text-base text-primary-100/90 leading-relaxed">
            Plan day-by-day itineraries, track your budget, and discover hidden gems around the world.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link href="/trips/new">
              <Button size="md" className="bg-white text-slate-900 hover:bg-slate-100 font-bold shadow-md">
                <Plus className="h-4 w-4 mr-1 text-primary-600" />
                <span>Start New Trip</span>
              </Button>
            </Link>
            <Link href="/discover">
              <Button size="md" variant="ghost" className="text-white hover:bg-white/10 font-semibold border border-white/20">
                <Compass className="h-4 w-4 mr-1.5" />
                <span>Explore Cities</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Decorative background shape */}
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 opacity-10 pointer-events-none">
          <Compass className="w-96 h-96 text-white" />
        </div>
      </section>

      {/* Quick Stats Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Plane className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Trips</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{totalTrips}</p>
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active & Upcoming</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{upcomingTrips.length}</p>
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Completed</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{completedTrips}</p>
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Bookmark className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Saved Places</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{savedDestinations.length}</p>
          </div>
        </div>
      </section>

      {/* Recent Trips Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Your Recent Travel Plans</h2>
            <p className="text-xs text-slate-500 mt-0.5">Quick access to manage and view itineraries</p>
          </div>
          <Link href="/trips" className="text-xs font-bold text-primary-600 hover:text-primary-700 flex items-center gap-1">
            <span>View All Trips</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoadingTrips ? (
          <div className="py-12 flex justify-center">
            <Spinner size="md" label="Loading your trips..." />
          </div>
        ) : trips.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4 shadow-xs">
            <EmptyState
              icon={<Plane className="h-8 w-8 text-primary-500" />}
              title="No Trips Created Yet"
              description="Start personalizing your first travel adventure right now."
              action={
                <Link href="/trips/new">
                  <Button size="md" variant="primary">
                    <Plus className="h-4 w-4 mr-1" />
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
                  className="group bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all flex flex-col overflow-hidden"
                >
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tripStatus={trip.status}>{TRIP_STATUS_LABELS[trip.status] ?? trip.status}</Badge>
                        <span className="text-xs font-semibold text-slate-400">
                          {duration} Days
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 group-hover:text-primary-600 transition-colors line-clamp-1">
                        {trip.title}
                      </h3>

                      {trip.description && (
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {trip.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span>{formatDisplayDate(trip.startDate)}</span>
                      </div>
                      {trip.totalBudget && (
                        <span className="font-bold text-slate-700">
                          {trip.currency} {parseFloat(trip.totalBudget).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Bottom Actions */}
                  <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 flex items-center justify-between">
                    <Link
                      href={`/trips/${trip.id}/itinerary`}
                      className="text-xs font-bold text-primary-600 hover:text-primary-700 flex items-center gap-1"
                    >
                      <span>Open Itinerary</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/trips/${trip.id}/budget`}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-700"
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
              <h2 className="text-xl font-bold text-slate-900">Your Bookmarked Destinations</h2>
              <p className="text-xs text-slate-500 mt-0.5">Cities saved for upcoming journeys</p>
            </div>
            <Link href="/discover" className="text-xs font-bold text-primary-600 hover:text-primary-700 flex items-center gap-1">
              <span>Explore More</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {savedDestinations.map((saved) => (
              <Link
                key={saved.id}
                href={`/discover/${saved.city.id}`}
                className="group bg-white rounded-2xl border border-slate-200/90 p-3 hover:shadow-md transition-all text-center space-y-2 block"
              >
                {saved.city.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={saved.city.imageUrl}
                    alt={saved.city.name}
                    className="h-20 w-full object-cover rounded-xl group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="h-20 w-full bg-primary-50 rounded-xl flex items-center justify-center text-primary-600">
                    <MapPin className="h-6 w-6" />
                  </div>
                )}
                <div>
                  <h4 className="text-xs font-bold text-slate-900 truncate group-hover:text-primary-600">
                    {saved.city.name}
                  </h4>
                  <p className="text-[10px] text-slate-400 truncate">{saved.city.country}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
