'use client'

// ============================================================
// NearbyDiscoveryPanel — Discover & Add Places Around Any Pin
// ============================================================

import React, { useMemo, useState } from 'react'
import { Compass, Plus, Search, Star, MapPin } from 'lucide-react'
import type { Coordinates, NearbyPlace, PlaceCategory } from '@/types/trip'
import { searchNearbyPlaces } from '@/services/placesService'

interface NearbyDiscoveryPanelProps {
  center: Coordinates
  anchorLabel: string
  dayNumber: number
  onAddPlace: (place: NearbyPlace) => void
}

const FILTER_OPTIONS: Array<{ label: string; value: PlaceCategory | 'ALL' }> = [
  { label: 'All', value: 'ALL' },
  { label: 'Attractions', value: 'ATTRACTION' },
  { label: 'Restaurants', value: 'RESTAURANT' },
  { label: 'Hotels', value: 'HOTEL' },
  { label: 'Nature', value: 'NATURE' },
  { label: 'Shopping', value: 'SHOPPING' },
]

export function NearbyDiscoveryPanel({
  center,
  anchorLabel,
  dayNumber,
  onAddPlace,
}: NearbyDiscoveryPanelProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<PlaceCategory | 'ALL'>('ALL')
  const [radiusKm, setRadiusKm] = useState(20)

  const places = useMemo(
    () => searchNearbyPlaces({ center, radiusKm, category, query, limit: 8 }),
    [center, radiusKm, category, query]
  )

  return (
    <div className="rounded-2xl border border-[#EAE5DA] bg-white p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-[#14243A] flex items-center gap-1.5">
            <Compass className="h-4 w-4 text-[#14243A]" />
            Nearby Discovery
          </h4>
          <p className="text-[11px] text-[#77808C]">
            Showing places within {radiusKm} km of <strong>{anchorLabel}</strong>
          </p>
        </div>

        <select
          value={radiusKm}
          onChange={(e) => setRadiusKm(Number(e.target.value))}
          aria-label="Search radius"
          className="text-[11px] font-semibold rounded-lg border border-[#EAE5DA] bg-[#F8F6F1] px-2 py-1"
        >
          <option value={5}>5 km</option>
          <option value={15}>15 km</option>
          <option value={25}>25 km</option>
          <option value={60}>60 km</option>
        </select>
      </div>

      <div className="relative">
        <Search className="h-3.5 w-3.5 text-[#77808C] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search nearby cafes, temples, museums..."
          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#EAE5DA] focus:ring-2 focus:ring-primary-500 focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setCategory(opt.value)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
              category === opt.value
                ? 'bg-[#14243A] text-white'
                : 'bg-[#F1EDE4] text-[#77808C] hover:bg-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {places.length === 0 ? (
        <div className="py-6 text-center text-xs text-[#77808C] border border-dashed border-[#EAE5DA] rounded-xl">
          No nearby places found. Try increasing the radius or clearing your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {places.map((place) => (
            <div
              key={place.id}
              className="rounded-xl border border-[#EAE5DA] p-3 flex flex-col justify-between gap-2 hover:border-primary-300 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <h5 className="text-xs font-bold text-[#14243A] leading-snug">{place.name}</h5>
                  <span className="text-[11px] font-bold text-[#4D5D4C] shrink-0">
                    {place.estimatedCostUsd > 0 ? `$${place.estimatedCostUsd}` : 'Free'}
                  </span>
                </div>
                <p className="text-[11px] text-[#77808C] line-clamp-2">{place.description}</p>
                <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#77808C]">
                  <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700">
                    <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-500" />
                    {place.rating.toFixed(1)}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <MapPin className="h-2.5 w-2.5" />
                    {place.distanceKm.toFixed(1)} km
                  </span>
                  <span className="uppercase font-semibold">{place.category}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onAddPlace(place)}
                className="inline-flex items-center justify-center gap-1 w-full py-1.5 rounded-lg bg-[#F8F6F1] text-[#263F5B] hover:bg-primary-100 text-[11px] font-bold transition-colors"
              >
                <Plus className="h-3 w-3" />
                Add to Day {dayNumber}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
