'use client'

// ============================================================
// AdminDashboard Component
// Fetches /api/admin/analytics (admin-only gated API)
// ============================================================

import React from 'react'
import useSWR from 'swr'
import {
  Users,
  Plane,
  Globe,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  MapPin,
  Receipt,
  Share2,
  Star,
  Clock,
} from 'lucide-react'
import type { AdminAnalytics, ApiResponse, TripStatus } from '@/types'
import { ACTIVITY_CATEGORY_LABELS, TRIP_STATUS_LABELS } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { formatDisplayDate } from '@/lib/utils/date'

const STATUS_ORDER: TripStatus[] = ['DRAFT', 'PLANNED', 'ONGOING', 'COMPLETED', 'CANCELLED']
const STATUS_BAR_COLORS: Record<TripStatus, string> = {
  DRAFT: 'bg-slate-400',
  PLANNED: 'bg-blue-500',
  ONGOING: 'bg-emerald-500',
  COMPLETED: 'bg-purple-500',
  CANCELLED: 'bg-red-500',
}

const fetcher = async (url: string): Promise<AdminAnalytics> => {
  const res = await fetch(url)
  const json: ApiResponse<AdminAnalytics> = await res.json()
  if (!res.ok || json.error || !json.data) {
    throw new Error(json.error || 'Failed to load admin analytics')
  }
  return json.data
}

export function AdminDashboard() {
  const { data, error, isLoading, isValidating, mutate } = useSWR<AdminAnalytics>(
    '/api/admin/analytics',
    fetcher,
    { revalidateOnFocus: false }
  )

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner size="lg" label="Loading platform analytics..." />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <ErrorState
          title="Unable to Load Analytics"
          description={error instanceof Error ? error.message : 'Admin access is required to view analytics.'}
          retry={() => mutate()}
        />
      </div>
    )
  }

  const totalTripsForBars = Math.max(data.totals.trips, 1)

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary-700 bg-primary-50 border border-primary-100 px-2.5 py-1 rounded-full">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin Only</span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            GlobeTrotter Analytics
          </h1>
          <p className="text-xs text-slate-500">
            Last updated {new Date(data.generatedAt).toLocaleString()}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => mutate()}
          isLoading={isValidating}
          className="font-semibold self-start sm:self-center"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Data</span>
        </Button>
      </div>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Users</span>
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 mt-2">{data.totals.users.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">Registered travelers</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Trips</span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Plane className="h-5 w-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 mt-2">{data.totals.trips.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">
            {data.totals.itineraryItems.toLocaleString()} itinerary items
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Cities</span>
            <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Globe className="h-5 w-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 mt-2">{data.totals.cities.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">Seeded destinations</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Activities</span>
            <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Sparkles className="h-5 w-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 mt-2">{data.totals.activities.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">Curated experiences</p>
        </div>
      </section>

      {/* Secondary Stats Row */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-xs">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Budget Items Tracked</p>
            <p className="text-lg font-black text-slate-900">{data.totals.budgetItems.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-xs">
          <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Share2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Active Public Shares</p>
            <p className="text-lg font-black text-slate-900">{data.totals.activeShares.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-xs">
          <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Trips per User</p>
            <p className="text-lg font-black text-slate-900">
              {data.totals.users > 0 ? (data.totals.trips / data.totals.users).toFixed(1) : '0.0'}
            </p>
          </div>
        </div>
      </section>

      {/* Trips by Status */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Trips by Status (Auto-Derived)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
          {STATUS_ORDER.map((status) => {
            const count = data.tripsByStatus[status] ?? 0
            const pct = Math.round((count / totalTripsForBars) * 100)
            return (
              <div key={status} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <Badge tripStatus={status}>{TRIP_STATUS_LABELS[status]}</Badge>
                  <span className="font-bold text-slate-900">{count}</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${STATUS_BAR_COLORS[status]}`}
                    style={{ width: `${data.totals.trips > 0 ? pct : 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">{data.totals.trips > 0 ? `${pct}%` : '0%'}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Popular Cities & Popular Activities */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary-600" />
              <span>Popular Cities</span>
            </h2>
            <span className="text-xs text-slate-400">Top {data.popularCities.length}</span>
          </div>

          {data.popularCities.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No city data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 pr-2">City</th>
                    <th className="py-2 px-2">Country</th>
                    <th className="py-2 px-2 text-right">Trip Days</th>
                    <th className="py-2 pl-2 text-right">Saves</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.popularCities.map((city) => (
                    <tr key={city.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-2 font-semibold text-slate-900">{city.name}</td>
                      <td className="py-2.5 px-2 text-slate-600">
                        {city.country} ({city.countryCode})
                      </td>
                      <td className="py-2.5 px-2 text-right font-bold text-slate-900">
                        {city.tripDayCount}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-slate-600">{city.savedCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span>Popular Activities</span>
            </h2>
            <span className="text-xs text-slate-400">Top {data.popularActivities.length}</span>
          </div>

          {data.popularActivities.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No activity data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 pr-2">Activity</th>
                    <th className="py-2 px-2">City</th>
                    <th className="py-2 px-2">Category</th>
                    <th className="py-2 px-2 text-right">Rating</th>
                    <th className="py-2 pl-2 text-right">Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.popularActivities.map((activity) => (
                    <tr key={activity.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-2 font-semibold text-slate-900">{activity.name}</td>
                      <td className="py-2.5 px-2 text-slate-600">{activity.cityName}</td>
                      <td className="py-2.5 px-2">
                        <Badge activityCategory={activity.category}>
                          {ACTIVITY_CATEGORY_LABELS[activity.category] ?? activity.category}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-2 text-right text-amber-600 font-semibold">
                        {activity.rating ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {parseFloat(activity.rating).toFixed(1)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-bold text-slate-900">
                        {activity.usageCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Recent Trips */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Recent Trips</h2>
        {data.recentTrips.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">No trips created yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2 pr-2">Title</th>
                  <th className="py-2 px-2">Owner</th>
                  <th className="py-2 px-2">Dates</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 pl-2 text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentTrips.map((trip) => (
                  <tr key={trip.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-2 font-semibold text-slate-900">{trip.title}</td>
                    <td className="py-2.5 px-2 text-slate-600">
                      {trip.ownerName ? `${trip.ownerName} (${trip.ownerEmail})` : trip.ownerEmail}
                    </td>
                    <td className="py-2.5 px-2 text-slate-600">
                      {formatDisplayDate(trip.startDate)} – {formatDisplayDate(trip.endDate)}
                    </td>
                    <td className="py-2.5 px-2">
                      <Badge tripStatus={trip.status}>{TRIP_STATUS_LABELS[trip.status]}</Badge>
                    </td>
                    <td className="py-2.5 pl-2 text-right text-slate-500">
                      {formatDisplayDate(trip.createdAt.slice(0, 10))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}
