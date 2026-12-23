'use client'

import * as React from 'react'
import Link from 'next/link'
import { MapPin, Globe, Compass, Plus, ArrowRight, Bookmark } from 'lucide-react'
import type { City } from '@/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useSavedDestinations } from '@/hooks/useSavedDestinations'

export interface CityCardProps {
  city: City
  onAddToTrip?: (city: City) => void
  className?: string
}

// Convert country code (ISO 2-letter) to flag emoji
function getCountryFlag(countryCode?: string | null): string {
  if (!countryCode || countryCode.length !== 2) return '🌐'
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0))
  return String.fromCodePoint(...codePoints)
}

export function CityCard({ city, onAddToTrip, className = '' }: CityCardProps) {
  const [imageError, setImageError] = React.useState(false)
  const flag = getCountryFlag(city.countryCode)
  const { isSaved, save, remove } = useSavedDestinations()
  const saved = isSaved(city.id)

  const handleToggleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (saved) {
      await remove(city.id)
    } else {
      await save(city.id)
    }
  }

  return (
    <Card
      noPadding
      className={`group overflow-hidden flex flex-col justify-between border-slate-200/80 hover:border-primary-300 hover:shadow-lg transition-all duration-300 rounded-2xl bg-white ${className}`}
    >
      {/* City Hero Image */}
      <div className="relative h-52 w-full overflow-hidden bg-gradient-to-br from-slate-800 to-slate-900">
        {!imageError && city.imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={city.imageUrl}
            alt={city.name}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-slate-300 p-4 text-center">
            <Compass className="h-12 w-12 text-slate-400/80 mb-2 animate-pulse" />
            <span className="text-sm font-semibold tracking-wide uppercase text-slate-300">
              {city.name}
            </span>
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

        {/* Top Badges & Bookmark Action */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-auto">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-black/50 text-white backdrop-blur-md border border-white/10 shadow-sm">
            <span className="text-sm leading-none">{flag}</span>
            <span>{city.countryCode}</span>
          </span>

          <div className="flex items-center gap-1.5">
            {city.timezone && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/90 text-slate-800 backdrop-blur-md shadow-sm">
                <Globe className="h-3 w-3 text-primary-600" />
                {city.timezone.split('/')[1]?.replace('_', ' ') || city.timezone}
              </span>
            )}

            <button
              type="button"
              onClick={handleToggleBookmark}
              className={`p-1.5 rounded-full backdrop-blur-md transition-colors ${
                saved
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-black/40 text-white hover:bg-black/60 border border-white/20'
              }`}
              title={saved ? 'Remove Bookmark' : 'Bookmark Destination'}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Bottom City Name on Image */}
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="text-xl font-bold text-white drop-shadow-md flex items-center gap-1.5">
            {city.name}
          </h3>
          <p className="text-xs font-medium text-slate-200 drop-shadow flex items-center gap-1">
            <MapPin className="h-3 w-3 text-primary-400 shrink-0" />
            {city.country}
          </p>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        {/* Description */}
        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {city.description || `Discover the iconic culture, attractions, and sights of ${city.name}, ${city.country}.`}
        </p>

        {/* Coordinates / Meta info */}
        {(city.latitude || city.longitude) && (
          <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
            <span>
              {city.latitude ? `${parseFloat(city.latitude).toFixed(2)}°N` : ''}
              {city.longitude ? `, ${parseFloat(city.longitude).toFixed(2)}°E` : ''}
            </span>
          </div>
        )}

        {/* Actions */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          {onAddToTrip ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onAddToTrip(city)}
              className="flex-1 text-xs font-semibold h-9 rounded-xl border-slate-200 hover:bg-primary-50 hover:text-primary-700 hover:border-primary-200 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Add to Trip
            </Button>
          ) : null}

          <Link href={`/discover/${city.id}`} className={onAddToTrip ? 'flex-1' : 'w-full'}>
            <Button
              type="button"
              variant="primary"
              size="sm"
              className="w-full text-xs font-semibold h-9 rounded-xl shadow-sm hover:shadow"
            >
              <span>Explore</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  )
}
