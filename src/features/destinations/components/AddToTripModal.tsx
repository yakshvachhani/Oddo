'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  Calendar,
  Clock,
  DollarSign,
  Plus,
  Check,
  AlertCircle,
  ArrowRight,
  MapPin,
  Sparkles,
  Plane,
} from 'lucide-react'
import type { City, Activity, Trip, ItineraryDay, ApiResponse } from '@/types'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { Badge } from '@/components/ui/Badge'
import { formatDisplayDate } from '@/lib/utils/date'

export interface AddToTripModalProps {
  isOpen: boolean
  onClose: () => void
  city?: City | null
  activity?: Activity | null
  onSuccess?: () => void
}

export function AddToTripModal({
  isOpen,
  onClose,
  city,
  activity,
  onSuccess,
}: AddToTripModalProps) {
  const [trips, setTrips] = React.useState<Trip[]>([])
  const [selectedTripId, setSelectedTripId] = React.useState<string>('')
  const [days, setDays] = React.useState<ItineraryDay[]>([])
  const [selectedDayId, setSelectedDayId] = React.useState<string>('')

  // Activity customization fields
  const [title, setTitle] = React.useState('')
  const [startTime, setStartTime] = React.useState('')
  const [endTime, setEndTime] = React.useState('')
  const [estimatedCost, setEstimatedCost] = React.useState('')
  const [durationMinutes, setDurationMinutes] = React.useState('')
  const [notes, setNotes] = React.useState('')

  // State
  const [isLoadingTrips, setIsLoadingTrips] = React.useState(false)
  const [isLoadingDays, setIsLoadingDays] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [successTripId, setSuccessTripId] = React.useState<string | null>(null)

  // Reset when modal opens with new item
  const openKey = isOpen ? `${city?.id ?? ''}:${activity?.id ?? ''}` : null
  const [prevOpenKey, setPrevOpenKey] = React.useState<string | null>(null)
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey)
    if (openKey !== null) {
      setError(null)
      setSuccessTripId(null)
      setSelectedDayId('')
      setIsLoadingTrips(true)

      if (activity) {
        setTitle(activity.name)
        setEstimatedCost(activity.estimatedCost ? parseFloat(activity.estimatedCost).toString() : '')
        setDurationMinutes(activity.durationMinutes ? activity.durationMinutes.toString() : '')
        setNotes('')
        setStartTime('')
        setEndTime('')
      }
    }
  }

  React.useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    fetch('/api/trips')
      .then((res) => res.json())
      .then((json: ApiResponse<{ trips: Trip[] }>) => {
        if (cancelled) return
        if (json.data?.trips) {
          setTrips(json.data.trips)
          if (json.data.trips.length > 0) {
            setSelectedTripId(json.data.trips[0].id)
          }
        }
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load your trips. Please check your connection.')
      })
      .finally(() => {
        if (!cancelled) setIsLoadingTrips(false)
      })
    return () => {
      cancelled = true
    }
  }, [isOpen, city, activity])

  // Fetch days when selectedTripId changes
  const [prevTripId, setPrevTripId] = React.useState('')
  if (selectedTripId !== prevTripId) {
    setPrevTripId(selectedTripId)
    if (selectedTripId) {
      setIsLoadingDays(true)
      setSelectedDayId('')
    } else {
      setDays([])
    }
  }

  React.useEffect(() => {
    if (!selectedTripId) return
    let cancelled = false
    fetch(`/api/trips/${selectedTripId}/itinerary`)
      .then((res) => res.json())
      .then((json: ApiResponse<{ days: ItineraryDay[] }>) => {
        if (cancelled) return
        if (json.data?.days) {
          setDays(json.data.days)
          if (json.data.days.length > 0) {
            setSelectedDayId(json.data.days[0].id)
          }
        }
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load itinerary days for this trip.')
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDays(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedTripId])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTripId) {
      setError('Please select a trip')
      return
    }
    if (!selectedDayId) {
      setError('Please select an itinerary day')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      if (city) {
        // Assign City to Day: PATCH /api/trips/[tripId]/itinerary/days/[dayId]
        const res = await fetch(`/api/trips/${selectedTripId}/itinerary/days/${selectedDayId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cityId: city.id,
          }),
        })
        const json: ApiResponse<any> = await res.json()
        if (!res.ok || json.error) {
          throw new Error(json.error || 'Failed to assign city to trip day')
        }
      } else if (activity) {
        // Add Activity to Day: POST /api/trips/[tripId]/itinerary/days/[dayId]/items
        const costNum = estimatedCost ? parseFloat(estimatedCost) : undefined
        const durNum = durationMinutes ? parseInt(durationMinutes, 10) : undefined

        const res = await fetch(
          `/api/trips/${selectedTripId}/itinerary/days/${selectedDayId}/items`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              activityId: activity.id,
              title: title.trim() || activity.name,
              description: activity.description || undefined,
              category: activity.category,
              startTime: startTime || undefined,
              endTime: endTime || undefined,
              durationMinutes: durNum && !isNaN(durNum) ? durNum : undefined,
              estimatedCost: costNum && !isNaN(costNum) ? costNum : undefined,
              currency: activity.currency || 'USD',
              notes: notes.trim() || undefined,
            }),
          }
        )
        const json: ApiResponse<any> = await res.json()
        if (!res.ok || json.error) {
          throw new Error(json.error || 'Failed to add activity to trip itinerary')
        }
      }

      setSuccessTripId(selectedTripId)
      onSuccess?.()
    } catch (err: any) {
      setError(err.message || 'An error occurred while adding to trip')
    } finally {
      setIsSubmitting(false)
    }
  }

  const modalTitle = city
    ? `Add ${city.name} to Trip`
    : activity
    ? `Add Activity to Trip`
    : 'Add to Trip'

  const modalDescription = city
    ? `Assign ${city.name}, ${city.country} to an itinerary day in your trip.`
    : activity
    ? `Schedule ${activity.name} into your trip's itinerary.`
    : ''

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      description={modalDescription}
      size="lg"
    >
      {/* Success State */}
      {successTripId ? (
        <div className="py-6 flex flex-col items-center text-center">
          <div className="h-16 w-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center mb-4">
            <Check className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-[#14243A]">
            Successfully Added!
          </h3>
          <p className="text-sm text-muted mt-1 max-w-sm">
            {city
              ? `${city.name} has been set as the destination for the selected day.`
              : `${activity?.name} has been added to your itinerary.`}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button variant="secondary" onClick={onClose}>
              Continue Browsing
            </Button>
            <Link href={`/trips/${successTripId}/itinerary`}>
              <Button variant="primary">
                <span>View in Itinerary</span>
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Target Item Summary */}
          {(city || activity) && (
            <div className="p-3.5 bg-[#F8F6F1] border border-[#EAE5DA] rounded-xl flex items-center gap-3">
              {city && city.imageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={city.imageUrl}
                  alt={city.name}
                  className="h-12 w-12 rounded-lg object-cover border border-[#EAE5DA]"
                />
              ) : activity && activity.imageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={activity.imageUrl}
                  alt={activity.name}
                  className="h-12 w-12 rounded-lg object-cover border border-[#EAE5DA]"
                />
              ) : (
                <div className="h-12 w-12 rounded-lg bg-primary-100 text-[#263F5B] flex items-center justify-center">
                  <MapPin className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-[#14243A] line-clamp-2">
                    {city ? city.name : activity?.name}
                  </h4>
                  {activity && (
                    <Badge activityCategory={activity.category} className="text-xs">
                      {activity.category}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted truncate">
                  {city ? `${city.country}` : activity?.description || 'Activity'}
                </p>
              </div>
            </div>
          )}

          {/* Step 1: Select Trip */}
          {isLoadingTrips ? (
            <div className="py-8 flex justify-center">
              <Spinner size="md" label="Loading your trips..." />
            </div>
          ) : trips.length === 0 ? (
            <div className="py-8 text-center bg-[#F8F6F1] border border-dashed border-[#EAE5DA] rounded-xl p-6">
              <Plane className="h-10 w-10 text-muted mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#252A31]">No Trips Created Yet</p>
              <p className="text-sm text-muted mt-1 max-w-xs mx-auto">
                You need an active trip before adding destinations or activities.
              </p>
              <Link href="/trips/new" className="inline-block mt-4">
                <Button size="sm" variant="primary">
                  <Plus className="h-4 w-4 mr-1" />
                  Create Your First Trip
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#252A31]">
                  Select Trip *
                </label>
                <select
                  value={selectedTripId}
                  onChange={(e) => setSelectedTripId(e.target.value)}
                  className="w-full rounded-xl border border-[#EAE5DA] bg-white px-3.5 py-2.5 text-sm text-[#14243A] focus:ring-2 focus:ring-primary-500 focus:outline-none"
                  required
                >
                  {trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({formatDisplayDate(t.startDate)} – {formatDisplayDate(t.endDate)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 2: Select Itinerary Day */}
              {isLoadingDays ? (
                <div className="py-4 flex justify-center">
                  <Spinner size="sm" label="Loading itinerary days..." />
                </div>
              ) : days.length === 0 ? (
                <div className="p-3 bg-[#C6A66B]/15 border border-amber-200 rounded-xl text-xs text-amber-800">
                  No days found in this trip.
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#252A31]">
                    Select Itinerary Day *
                  </label>
                  <select
                    value={selectedDayId}
                    onChange={(e) => setSelectedDayId(e.target.value)}
                    className="w-full rounded-xl border border-[#EAE5DA] bg-white px-3.5 py-2.5 text-sm text-[#14243A] focus:ring-2 focus:ring-primary-500 focus:outline-none"
                    required
                  >
                    {days.map((d) => (
                      <option key={d.id} value={d.id}>
                        Day {d.dayNumber} · {formatDisplayDate(d.date)} {d.city ? `(${d.city.name})` : '(No city assigned)'}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Activity Customization (Only when adding activity) */}
              {activity && (
                <div className="pt-2 border-t border-[#EAE5DA] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Start Time"
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                    <Input
                      label="End Time"
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label={`Estimated Cost (${activity.currency || 'USD'})`}
                      type="number"
                      step="0.01"
                      min="0"
                      value={estimatedCost}
                      onChange={(e) => setEstimatedCost(e.target.value)}
                      placeholder="0.00"
                    />
                    <Input
                      label="Duration (minutes)"
                      type="number"
                      min="1"
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      placeholder="e.g. 60"
                    />
                  </div>

                  <Textarea
                    label="Notes / Instructions"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Bring camera, arrive 15 min early..."
                  />
                </div>
              )}

              {/* Modal Footer */}
              <div className="pt-4 border-t border-[#EAE5DA] flex items-center justify-end gap-3">
                <Button variant="secondary" type="button" onClick={onClose} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                  disabled={!selectedDayId}
                  className="font-semibold"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  {city ? 'Assign City to Day' : 'Add to Day'}
                </Button>
              </div>
            </>
          )}
        </form>
      )}
    </Modal>
  )
}
