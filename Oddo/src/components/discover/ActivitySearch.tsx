'use client'

import * as React from 'react'
import {
  Search,
  SlidersHorizontal,
  X,
  Filter,
  Star,
  DollarSign,
  Clock,
  Compass,
  Landmark,
  UtensilsCrossed,
  Mountain,
  ShoppingBag,
  Heart,
  Plane,
  Sparkles,
  MapPin,
} from 'lucide-react'
import type { Activity, ActivityCategory } from '@/types'
import { useCityActivities, useSearchActivities } from '@/hooks/useActivities'
import { ActivityCard, CATEGORY_ICONS } from './ActivityCard'
import { ActivityDetailModal } from './ActivityDetailModal'
import { AddToTripModal } from './AddToTripModal'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'

const ALL_CATEGORIES: Array<{ key: ActivityCategory | 'ALL'; label: string; icon: any }> = [
  { key: 'ALL', label: 'All Categories', icon: Compass },
  { key: 'SIGHTSEEING', label: 'Sightseeing', icon: Landmark },
  { key: 'FOOD', label: 'Food & Drink', icon: UtensilsCrossed },
  { key: 'CULTURE', label: 'Culture & Arts', icon: Sparkles },
  { key: 'ADVENTURE', label: 'Adventure', icon: Mountain },
  { key: 'SHOPPING', label: 'Shopping', icon: ShoppingBag },
  { key: 'WELLNESS', label: 'Wellness & Spa', icon: Heart },
  { key: 'TRANSPORT', label: 'Transport', icon: Plane },
  { key: 'OTHER', label: 'Other', icon: MapPin },
]

export interface ActivitySearchProps {
  cityId?: string
  initialQuery?: string
  initialCategory?: ActivityCategory | 'ALL'
  onAddToItinerary?: (activity: Activity) => void
  className?: string
}

export function ActivitySearch({
  cityId,
  initialQuery = '',
  initialCategory = 'ALL',
  onAddToItinerary,
  className = '',
}: ActivitySearchProps) {
  // Filters State
  const [searchTerm, setSearchTerm] = React.useState(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = React.useState(initialQuery)
  const [selectedCategory, setSelectedCategory] = React.useState<ActivityCategory | 'ALL'>(initialCategory)
  const [costFilter, setCostFilter] = React.useState<'ALL' | 'FREE' | 'UNDER_25' | 'MID_25_75' | 'OVER_75'>('ALL')
  const [durationFilter, setDurationFilter] = React.useState<'ALL' | 'SHORT' | 'MEDIUM' | 'LONG'>('ALL')
  const [sortBy, setSortBy] = React.useState<'rating' | 'cost_asc' | 'cost_desc' | 'duration' | 'name'>('rating')

  // Modals
  const [detailActivity, setDetailActivity] = React.useState<Activity | null>(null)
  const [tripModalActivity, setTripModalActivity] = React.useState<Activity | null>(null)

  // 300ms Debounce
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchTerm)
    }, 300)
    return () => clearTimeout(handler)
  }, [searchTerm])

  // Fetch data using CityActivities or GlobalSearchActivities
  const cityData = useCityActivities(
    cityId,
    {
      query: debouncedQuery,
      category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
      limit: 100,
    }
  )

  const globalData = useSearchActivities(
    !cityId
      ? {
          query: debouncedQuery,
          category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
          limit: 100,
        }
      : { limit: 0 }
  )

  const { activities, isLoading, error, mutate } = cityId ? cityData : globalData

  // Client-side filtering for cost & duration, plus sorting
  const filteredAndSortedActivities = React.useMemo(() => {
    let result = [...activities]

    // 1. Cost Filter
    if (costFilter !== 'ALL') {
      result = result.filter((a) => {
        const cost = a.estimatedCost ? parseFloat(a.estimatedCost) : 0
        if (costFilter === 'FREE') return cost === 0
        if (costFilter === 'UNDER_25') return cost > 0 && cost <= 25
        if (costFilter === 'MID_25_75') return cost > 25 && cost <= 75
        if (costFilter === 'OVER_75') return cost > 75
        return true
      })
    }

    // 2. Duration Filter
    if (durationFilter !== 'ALL') {
      result = result.filter((a) => {
        const dur = a.durationMinutes || 0
        if (durationFilter === 'SHORT') return dur > 0 && dur <= 60
        if (durationFilter === 'MEDIUM') return dur > 60 && dur <= 180
        if (durationFilter === 'LONG') return dur > 180
        return true
      })
    }

    // 3. Sorting
    result.sort((a, b) => {
      if (sortBy === 'rating') {
        const rA = a.rating ? parseFloat(a.rating) : 0
        const rB = b.rating ? parseFloat(b.rating) : 0
        return rB - rA
      }
      if (sortBy === 'cost_asc') {
        const cA = a.estimatedCost ? parseFloat(a.estimatedCost) : 0
        const cB = b.estimatedCost ? parseFloat(b.estimatedCost) : 0
        return cA - cB
      }
      if (sortBy === 'cost_desc') {
        const cA = a.estimatedCost ? parseFloat(a.estimatedCost) : 0
        const cB = b.estimatedCost ? parseFloat(b.estimatedCost) : 0
        return cB - cA
      }
      if (sortBy === 'duration') {
        const dA = a.durationMinutes || 0
        const dB = b.durationMinutes || 0
        return dA - dB
      }
      return a.name.localeCompare(b.name)
    })

    return result
  }, [activities, costFilter, durationFilter, sortBy])

  const handleClearFilters = () => {
    setSearchTerm('')
    setDebouncedQuery('')
    setSelectedCategory('ALL')
    setCostFilter('ALL')
    setDurationFilter('ALL')
    setSortBy('rating')
  }

  const hasActiveFilters =
    Boolean(searchTerm) ||
    selectedCategory !== 'ALL' ||
    costFilter !== 'ALL' ||
    durationFilter !== 'ALL' ||
    sortBy !== 'rating'

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Search & Filter Header Box */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm space-y-4">
        {/* Main Search Input & Controls */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search activities by name, category, or experience..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-200/60"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Cost Filter */}
          <div className="w-full md:w-44 shrink-0">
            <div className="relative">
              <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                value={costFilter}
                onChange={(e) => setCostFilter(e.target.value as any)}
                className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white appearance-none cursor-pointer"
              >
                <option value="ALL">All Costs</option>
                <option value="FREE">Free Only</option>
                <option value="UNDER_25">Under $25</option>
                <option value="MID_25_75">$25 – $75</option>
                <option value="OVER_75">$75+</option>
              </select>
            </div>
          </div>

          {/* Duration Filter */}
          <div className="w-full md:w-44 shrink-0">
            <div className="relative">
              <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                value={durationFilter}
                onChange={(e) => setDurationFilter(e.target.value as any)}
                className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white appearance-none cursor-pointer"
              >
                <option value="ALL">All Durations</option>
                <option value="SHORT">&lt; 1 hour</option>
                <option value="MEDIUM">1 – 3 hours</option>
                <option value="LONG">3+ hours</option>
              </select>
            </div>
          </div>

          {/* Sort By */}
          <div className="w-full md:w-44 shrink-0">
            <div className="relative">
              <SlidersHorizontal className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white appearance-none cursor-pointer"
              >
                <option value="rating">Top Rated</option>
                <option value="cost_asc">Cost: Low to High</option>
                <option value="cost_desc">Cost: High to Low</option>
                <option value="duration">Shortest Time</option>
                <option value="name">Name (A-Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
          {ALL_CATEGORIES.map((cat) => {
            const Icon = cat.icon
            const isSelected = selectedCategory === cat.key
            return (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-primary-600 text-white shadow-sm ring-2 ring-primary-300'
                    : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{cat.label}</span>
              </button>
            )
          })}
        </div>

        {/* Status bar */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800">
              {isLoading ? 'Loading activities...' : `${filteredAndSortedActivities.length} activities found`}
            </span>
            {hasActiveFilters && (
              <span className="text-slate-400">• Filtered results</span>
            )}
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="text-primary-600 hover:text-primary-800 font-semibold inline-flex items-center gap-1"
            >
              <X className="h-3 w-3" />
              Reset all filters
            </button>
          )}
        </div>
      </div>

      {/* Activities Grid or States */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center">
          <Spinner size="lg" label="Searching curated activities..." />
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load activities"
          description={error.message || 'Unable to retrieve activities at this moment.'}
          retry={() => mutate()}
        />
      ) : filteredAndSortedActivities.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-10 w-10 text-primary-500" />}
          title="No activities found"
          description="No activities matched your current search criteria or category filter."
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear Filter Criteria
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAndSortedActivities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              onViewDetails={(act) => setDetailActivity(act)}
              onAddToItinerary={onAddToItinerary}
              onAddToTrip={!onAddToItinerary ? (act) => setTripModalActivity(act) : undefined}
            />
          ))}
        </div>
      )}

      {/* Quick View Modal */}
      <ActivityDetailModal
        isOpen={Boolean(detailActivity)}
        onClose={() => setDetailActivity(null)}
        activity={detailActivity}
        onAddToItinerary={
          onAddToItinerary
            ? (act) => {
                setDetailActivity(null)
                onAddToItinerary(act)
              }
            : undefined
        }
        onAddToTrip={
          !onAddToItinerary
            ? (act) => {
                setDetailActivity(null)
                setTripModalActivity(act)
              }
            : undefined
        }
      />

      {/* Add to Trip Modal */}
      <AddToTripModal
        isOpen={Boolean(tripModalActivity)}
        onClose={() => setTripModalActivity(null)}
        activity={tripModalActivity}
      />
    </div>
  )
}
