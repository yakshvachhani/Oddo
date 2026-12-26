'use client'

import * as React from 'react'
import Link from 'next/link'
import { Camera, Route, Star, UserPlus, Users, type LucideIcon } from 'lucide-react'
import { ErrorState } from '@/components/ui/ErrorState'
import { PageSpinner } from '@/components/ui/Spinner'
import { GROWTH_RANGES, type AdminOverview, type GrowthMetric, type GrowthRange } from '@/lib/admin/types'
import { GrowthChart } from './GrowthChart'
import { CARD, PageHeader, count, plural, useAdminData, utcDateTime } from './kit'

const TILES: Array<{ metric: GrowthMetric; label: string; chart: string; icon: LucideIcon; href?: string }> = [
  { metric: 'users', label: 'Users', chart: 'New users', icon: Users, href: '/admin/users' },
  { metric: 'trips', label: 'Trips', chart: 'New trips', icon: Route, href: '/admin/trips' },
  { metric: 'photos', label: 'Photos', chart: 'New photos', icon: Camera },
  { metric: 'reviews', label: 'Reviews', chart: 'New reviews', icon: Star, href: '/admin/reviews' },
]

const ACTIVITY = {
  signup: { icon: UserPlus, text: 'joined' },
  trip: { icon: Route, text: 'created a trip' },
  photo: { icon: Camera, text: 'uploaded a photo' },
  review: { icon: Star, text: 'reviewed' },
} as const

export function OverviewView() {
  const [days, setDays] = React.useState<GrowthRange>(30)
  const { data, error, isLoading, mutate } = useAdminData<AdminOverview>(`/api/admin/stats?days=${days}`)

  if (error) return <ErrorState title="Could not load the overview" description={error.message} retry={() => void mutate()} />
  if (!data) return <PageSpinner label="Loading overview..." />
  const mostTrips = Math.max(1, ...data.popularCities.map((c) => c.trips))

  return (
    <>
      <PageHeader title="Overview" description={`Counted ${utcDateTime(data.generatedAt)}.`} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {TILES.map(({ metric, label, icon: Icon, href }) => {
          const tile = (
            <>
              <span className="flex items-center justify-between gap-2 text-sm font-semibold text-muted">
                {label}
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-subtle text-gold-ink"><Icon className="h-4 w-4" /></span>
              </span>
              <span className="mt-1 block text-3xl font-semibold text-navy">{count(data.totals[metric])}</span>
              <span className="mt-1 block text-xs text-muted">+{count(data.last24h[metric])} in 24h</span>
            </>
          )
          const box = `${CARD} block border-t-2 border-t-gold p-4`
          return href ? (
            <Link key={metric} href={href} className={`${box} hover:shadow-luxury-hover`}>{tile}</Link>
          ) : (
            <div key={metric} className={box}>{tile}</div>
          )
        })}
      </div>

      <section className="space-y-3" aria-labelledby="growth">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="growth" className="text-2xl font-semibold text-navy">Growth</h2>
          <div role="group" aria-label="Period" className="flex rounded-lg border border-sand bg-white p-1">
            {GROWTH_RANGES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={days === r}
                onClick={() => setDays(r)}
                className={`flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ${days === r ? 'bg-navy text-white' : 'text-muted hover:text-navy'}`}
              >
                {r} days
              </button>
            ))}
          </div>
        </div>
        <div className={`grid gap-4 transition-opacity md:grid-cols-2 ${isLoading ? 'opacity-60' : ''}`}>
          {TILES.map(({ metric, chart }) => <GrowthChart key={metric} title={chart} series={data.growth[metric]} days={data.days} />)}
        </div>
        {data.days === 90 && <p className="text-xs text-muted">Each bar is one week, ending today.</p>}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${CARD} min-w-0 p-4 sm:p-5`}>
          <h2 className="text-xl font-semibold text-navy">Popular cities</h2>
          <p className="text-xs text-muted">By number of trips, all time.</p>
          {data.popularCities.length === 0 ? (
            <p className="py-6 text-sm text-muted">No trip has a city yet.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {data.popularCities.map((c) => (
                <li key={c.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate"><span className="font-medium text-ink">{c.name}</span> <span className="text-muted">{c.country}</span></span>
                    <span className="shrink-0 tabular-nums text-ink">{plural(c.trips, 'trip')}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-r bg-ocean" style={{ width: `${(c.trips / mostTrips) * 100}%` }} />
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className={`${CARD} min-w-0 p-4 sm:p-5`}>
          <h2 className="text-xl font-semibold text-navy">Recent activity</h2>
          <p className="text-xs text-muted">Sign-ups, new trips, photos and reviews.</p>
          {data.recentActivity.length === 0 ? (
            <p className="py-6 text-sm text-muted">Nothing yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-sand">
              {data.recentActivity.map((a) => {
                const { icon: Icon, text } = ACTIVITY[a.kind]
                return (
                  <li key={a.id} className="flex items-start gap-3 py-2.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ivory-dark text-navy"><Icon className="h-4 w-4" /></span>
                    <div className="min-w-0 text-sm">
                      <p className="[overflow-wrap:anywhere]"><span className="font-medium">{a.who}</span> {text}{a.place ? ` ${a.place}` : ''}</p>
                      <p className="text-xs text-muted">{utcDateTime(a.at)}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
