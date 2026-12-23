'use client'

// ============================================================
// TripFormModal — Create / Edit Multi-City Trips
// ============================================================

import React, { useEffect, useState } from 'react'
import { MapPin, Plus, Search, X, AlertCircle } from 'lucide-react'
import type { Destination, TripPlan } from '@/types/trip'
import { getFeaturedDestinations, searchDestinations } from '@/services/placesService'
import type { TripFormInput } from './useItineraryState'

interface TripFormModalProps {
  isOpen: boolean
  initialTrip?: TripPlan | null
  onClose: () => void
  onSubmit: (input: TripFormInput) => void
}

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD']

export function TripFormModal({
  isOpen,
  initialTrip,
  onClose,
  onSubmit,
}: TripFormModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [coverImageUrl, setCoverImageUrl] = useState('')
  const [startDate, setStartDate] = useState('2027-05-01')
  const [endDate, setEndDate] = useState('2027-05-04')
  const [currency, setCurrency] = useState('USD')
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [destQuery, setDestQuery] = useState('')
  const [destSuggestions, setDestSuggestions] = useState<Destination[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    setError(null)
    if (initialTrip) {
      setTitle(initialTrip.title)
      setDescription(initialTrip.description ?? '')
      setCoverImageUrl(initialTrip.coverImageUrl ?? '')
      setStartDate(initialTrip.startDate)
      setEndDate(initialTrip.endDate)
      setCurrency(initialTrip.currency)
      setDestinations(initialTrip.destinations)
    } else {
      setTitle('')
      setDescription('')
      setCoverImageUrl('')
      setStartDate('2027-05-01')
      setEndDate('2027-05-04')
      setCurrency('USD')
      setDestinations([])
    }
    setDestQuery('')
    setDestSuggestions(getFeaturedDestinations())
  }, [isOpen, initialTrip])

  useEffect(() => {
    if (!isOpen) return
    let active = true
    const timer = setTimeout(async () => {
      const results = await searchDestinations(destQuery, { allowRemote: true })
      if (active) setDestSuggestions(results)
    }, 200)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [destQuery, isOpen])

  if (!isOpen) return null

  const toggleDestination = (dest: Destination) => {
    setDestinations((prev) =>
      prev.some((d) => d.id === dest.id)
        ? prev.filter((d) => d.id !== dest.id)
        : [...prev, dest]
    )
  }

  const handleAddCustomDestination = () => {
    const trimmed = destQuery.trim()
    if (!trimmed) return
    const [cityPart, countryPart] = trimmed.split(',').map((s) => s.trim())
    const custom: Destination = {
      id: `custom-${cityPart.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      city: cityPart,
      country: countryPart || 'Custom',
      countryCode: (countryPart || 'XX').slice(0, 2).toUpperCase(),
      coordinates: { lat: 35.6762, lng: 139.6503 },
    }
    setDestinations((prev) => [...prev, custom])
    setDestQuery('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Trip title is required.')
      return
    }
    if (!startDate || !endDate || new Date(endDate) < new Date(startDate)) {
      setError('End date must be on or after the start date.')
      return
    }
    if (destinations.length === 0) {
      setError('Add at least one destination city.')
      return
    }

    onSubmit({
      title,
      description,
      coverImageUrl,
      startDate,
      endDate,
      currency,
      destinations,
    })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trip-form-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 id="trip-form-title" className="text-lg font-bold text-slate-900">
              {initialTrip ? 'Edit Trip Details' : 'Create New Trip'}
            </h2>
            <p className="text-xs text-slate-500">
              Multi-city and multi-country itineraries auto-generate Day 1..N tabs.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Trip Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Summer Europe Rail Loop"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date *</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End Date *</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Multi-City Destination Picker */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Destinations (Multi-city / Multi-country) *
            </label>

            {destinations.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {destinations.map((dest) => (
                  <span
                    key={dest.id}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-200 px-2.5 py-1 rounded-full"
                  >
                    <MapPin className="h-3 w-3" />
                    {dest.city}, {dest.country}
                    <button
                      type="button"
                      onClick={() => toggleDestination(dest)}
                      aria-label={`Remove ${dest.city}`}
                      className="hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={destQuery}
                  onChange={(e) => setDestQuery(e.target.value)}
                  placeholder="Search city or type 'Rome, Italy'..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleAddCustomDestination}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Custom
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {destSuggestions.map((dest) => {
                const selected = destinations.some((d) => d.id === dest.id)
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => toggleDestination(dest)}
                    className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                      selected
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-primary-300'
                    }`}
                  >
                    {dest.city} <span className="opacity-75">({dest.countryCode})</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Cover Image URL (Optional)
            </label>
            <input
              type="url"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Trip goals, travel pace, or notes..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold rounded-xl bg-primary-600 text-white hover:bg-primary-700 shadow-sm"
            >
              {initialTrip ? 'Save Changes' : 'Create Trip'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
