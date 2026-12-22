'use client'

import * as React from 'react'
import dynamic from 'next/dynamic'
import {
  Search,
  Filter,
  X,
  Globe,
  SlidersHorizontal,
  Compass,
  LayoutGrid,
  Map as MapIcon,
} from 'lucide-react'
import type { City } from '@/types'
import { useCities } from '@/hooks/useCities'
import { CityCard } from './CityCard'
import { AddToTripModal } from './AddToTripModal'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'

const CityMap = dynamic(
  () => import('./CityMap').then((mod) => mod.CityMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[520px] rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center">
        <Spinner size="lg" label="Loading interactive map..." />
      </div>
    ),
  }
)

// Curated popular country quick-filters
const POPULAR_COUNTRIES = [
  { label: 'All Destinations', code: '' },
  { label: 'Japan 🇯🇵', code: 'JP' },
  { label: 'France 🇫🇷', code: 'FR' },
  { label: 'United States 🇺🇸', code: 'US' },
  { label: 'United Kingdom 🇬🇧', code: 'GB' },
  { label: 'Italy 🇮🇹', code: 'IT' },
  { label: 'India 🇮🇳', code: 'IN' },
  { label: 'Spain 🇪🇸', code: 'ES' },
  { label: 'Australia 🇦🇺', code: 'AU' },
  { label: 'Canada 🇨🇦', code: 'CA' },
]

export interface CitySearchProps {
  initialQuery?: string
  initialCountry?: string
  className?: string
  onSelectCity?: (city: City) => void
}

export function CitySearch({
  initialQuery = '',
  initialCountry = '',
  className = '',
  onSelectCity,
}: CitySearchProps) {
  // Input states
  const [searchTerm, setSearchTerm] = React.useState(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = React.useState(initialQuery)
  const [selectedCountry, setSelectedCountry] = React.useState(initialCountry)
  const [sortBy, setSortBy] = React.useState<'name' | 'country'>('name')
  const [viewMode, setViewMode] = React.useState<'list' | 'map'>('list')

  // Modal state for Add to Trip
  const [modalCity, setModalCity] = React.useState<City | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false)

  // 300ms Debounce effect
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchTerm)
    }, 300)
    return () => clearTimeout(handler)
  }, [searchTerm])

  // Data fetching via SWR hook
  const { cities, total, isLoading, error, mutate } = useCities({
    query: debouncedQuery,
    country: selectedCountry,
    limit: 60,
  })

  // Client-side sort
  const sortedCities = React.useMemo(() => {
    return [...cities].sort((a, b) => {
      if (sortBy === 'country') {
        const countryCompare = a.country.localeCompare(b.country)
        return countryCompare !== 0 ? countryCompare : a.name.localeCompare(b.name)
      }
      return a.name.localeCompare(b.name)
    })
  }, [cities, sortBy])

  // Extract all unique country codes from returned or popular data for select dropdown
  const uniqueCountries = React.useMemo(() => {
    const map = new Map<string, string>()
    cities.forEach((c) => map.set(c.countryCode, c.country))
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]))
  }, [cities])

  const handleOpenAddModal = (city: City) => {
    setModalCity(city)
    setIsAddModalOpen(true)
  }

  const handleClearFilters = () => {
    setSearchTerm('')
    setDebouncedQuery('')
    setSelectedCountry('')
  }

  const hasActiveFilters = Boolean(searchTerm || selectedCountry)

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Search and Filters Control Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search cities by name, country, or keyword..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-200/60"
                aria-label="Clear search input"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Country Dropdown Filter */}
          <div className="w-full md:w-56 shrink-0">
            <div className="relative">
              <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white appearance-none cursor-pointer"
              >
                <option value="">All Countries</option>
                {uniqueCountries.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name} ({code})
                  </option>
                ))}
              </select>
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <Filter className="h-3.5 w-3.5" />
              </div>
            </div>
          </div>

          {/* Sort By Dropdown */}
          <div className="w-full md:w-44 shrink-0">
            <div className="relative">
              <SlidersHorizontal className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'name' | 'country')}
                className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white appearance-none cursor-pointer"
              >
                <option value="name">Sort: City (A-Z)</option>
                <option value="country">Sort: Country</option>
              </select>
            </div>
          </div>
        </div>

        {/* Quick Country Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <span className="text-slate-400 font-medium whitespace-nowrap mr-1">Popular:</span>
          {POPULAR_COUNTRIES.map((c) => {
            const isActive = selectedCountry === c.code
            return (
              <button
                key={c.code || 'all'}
                onClick={() => setSelectedCountry(c.code)}
                className={`px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {c.label}
              </button>
            )
          })}
        </div>

        {/* Status bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800">
              {isLoading ? 'Searching...' : `${sortedCities.length} ${sortedCities.length === 1 ? 'city' : 'cities'} found`}
            </span>
            {hasActiveFilters && (
              <span className="text-slate-400">• Filtering active</span>
            )}
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="ml-2 text-primary-600 hover:text-primary-800 font-semibold inline-flex items-center gap-1"
              >
                <X className="h-3 w-3" />
                Clear all filters
              </button>
            )}
          </div>

          {/* List / Map View Toggle */}
          <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/70">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              aria-pressed={viewMode === 'map'}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'map'
                  ? 'bg-white text-primary-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content State Rendering */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center">
          <Spinner size="lg" label="Discovering cities..." />
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load cities"
          description={error.message || 'Unable to connect to the City API.'}
          retry={() => mutate()}
        />
      ) : sortedCities.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-10 w-10 text-primary-500" />}
          title={searchTerm ? `No cities found for "${searchTerm}"` : 'No cities found'}
          description="Try modifying your search keywords or clearing country filters to explore more destinations."
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={handleClearFilters}>
                Reset Search Filters
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'map' ? (
        /* Interactive Map View */
        <CityMap
          cities={sortedCities}
          onAddToTrip={handleOpenAddModal}
          onSelectCity={onSelectCity}
          heightClassName="h-[520px]"
        />
      ) : (
        /* Results Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedCities.map((city) => (
            <CityCard
              key={city.id}
              city={city}
              onAddToTrip={handleOpenAddModal}
            />
          ))}
        </div>
      )}

      {/* Add to Trip Modal */}
      <AddToTripModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        city={modalCity}
      />
    </div>
  )
}
