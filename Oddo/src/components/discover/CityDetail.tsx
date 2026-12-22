'use client'

import * as React from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import {
  MapPin,
  Globe,
  Compass,
  Plus,
  ChevronRight,
  Sparkles,
  ArrowLeft,
} from 'lucide-react'
import type { City, Activity } from '@/types'
import { ActivitySearch } from './ActivitySearch'
import { AddToTripModal } from './AddToTripModal'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'

const CityMap = dynamic(
  () => import('./CityMap').then((mod) => mod.CityMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[260px] rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center">
        <Spinner size="md" label="Loading city map..." />
      </div>
    ),
  }
)

export interface CityDetailProps {
  city: City
  onAddToItinerary?: (activity: Activity) => void
  className?: string
}

function getCountryFlag(countryCode?: string | null): string {
  if (!countryCode || countryCode.length !== 2) return '🌐'
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0))
  return String.fromCodePoint(...codePoints)
}

export function CityDetail({
  city,
  onAddToItinerary,
  className = '',
}: CityDetailProps) {
  const [imageError, setImageError] = React.useState(false)
  const [isAddCityModalOpen, setIsAddCityModalOpen] = React.useState(false)

  const flag = getCountryFlag(city.countryCode)

  return (
    <div className={`space-y-8 ${className}`}>
      {/* Breadcrumb Bar */}
      <nav className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1 hover:text-primary-600 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Discover Cities</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <span className="text-slate-900 font-semibold truncate">{city.name}</span>
      </nav>

      {/* City Hero Section */}
      <div className="relative rounded-3xl overflow-hidden border border-slate-200/90 shadow-sm bg-slate-900 min-h-[320px] flex flex-col justify-end">
        {/* Background Image */}
        {!imageError && city.imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={city.imageUrl}
            alt={city.name}
            onError={() => setImageError(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-primary-950 to-slate-900 flex items-center justify-center">
            <Compass className="h-24 w-24 text-white/10" />
          </div>
        )}

        {/* Gradient Overlay for Readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />

        {/* Hero Content */}
        <div className="relative p-6 sm:p-8 md:p-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-white backdrop-blur-md border border-white/20">
                <span className="text-sm">{flag}</span>
                <span>{city.country}</span>
              </span>

              {city.timezone && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-black/40 text-slate-200 backdrop-blur-md border border-white/10">
                  <Globe className="h-3.5 w-3.5 text-primary-400" />
                  <span>{city.timezone}</span>
                </span>
              )}

              {(city.latitude || city.longitude) && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-mono text-slate-300 bg-black/40 backdrop-blur-md border border-white/10">
                  <MapPin className="h-3 w-3 text-primary-400" />
                  <span>
                    {city.latitude ? `${parseFloat(city.latitude).toFixed(2)}°N` : ''}
                    {city.longitude ? `, ${parseFloat(city.longitude).toFixed(2)}°E` : ''}
                  </span>
                </span>
              )}
            </div>

            {/* City Title */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight drop-shadow-md">
              {city.name}
            </h1>

            {/* Description */}
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed drop-shadow max-w-xl">
              {city.description ||
                `Immerse yourself in ${city.name}, ${city.country}. Discover world-class landmarks, local delicacies, and top activities.`}
            </p>
          </div>

          {/* Primary Hero Action */}
          <div className="shrink-0 w-full md:w-auto">
            <Button
              size="lg"
              variant="primary"
              onClick={() => setIsAddCityModalOpen(true)}
              className="w-full md:w-auto font-bold shadow-lg h-12 px-6 rounded-2xl text-sm"
            >
              <Plus className="h-5 w-5 mr-1.5" />
              Add City to Trip
            </Button>
          </div>
        </div>
      </div>

      {/* Interactive Location Map */}
      {city.latitude !== null && city.longitude !== null && (
        <div className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary-600" />
            <span>Location Map</span>
          </h2>
          <CityMap
            cities={[city]}
            heightClassName="h-[260px]"
            singleCityZoom={10}
          />
        </div>
      )}

      {/* Activities Section */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary-600" />
              Activities in {city.name}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Explore curated sightseeing, culinary spots, culture, and adventures in {city.name}.
            </p>
          </div>
        </div>

        {/* Activity Search Grid */}
        <ActivitySearch
          cityId={city.id}
          onAddToItinerary={onAddToItinerary}
        />
      </div>

      {/* Add City to Trip Modal */}
      <AddToTripModal
        isOpen={isAddCityModalOpen}
        onClose={() => setIsAddCityModalOpen(false)}
        city={city}
      />
    </div>
  )
}
