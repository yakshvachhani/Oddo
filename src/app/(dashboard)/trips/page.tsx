'use client'

// ============================================================
// My Trips Page
// Route: /trips
// Owner: Dhanvi / Yaksh
// ============================================================

import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import {
  Plus,
  Calendar,
  Layers,
  MapPin,
  Trash2,
  Share2,
  ExternalLink,
  ArrowRight,
  Plane,
  AlertCircle,
  Search,
  Filter,
} from 'lucide-react'
import { useTrips } from '@/hooks/useTrips'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Spinner'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDisplayDate, tripDurationDays } from '@/lib/utils/date'
import type { TripStatus } from '@/types'
import { formatAmount } from '@/lib/utils/budget'

const STATUS_FILTERS: Array<{ label: string; value: TripStatus | 'ALL' }> = [
  { label: 'All Trips', value: 'ALL' },
  { label: 'Planned', value: 'PLANNED' },
  { label: 'Ongoing', value: 'ONGOING' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Drafts', value: 'DRAFT' },
  { label: 'Cancelled', value: 'CANCELLED' },
]

export default function MyTripsPage() {
  const [selectedStatus, setSelectedStatus] = useState<TripStatus | 'ALL'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [tripToDelete, setTripToDelete] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const { trips, isLoading, error, deleteTrip, mutate } = useTrips(
    selectedStatus === 'ALL' ? undefined : selectedStatus
  )

  const filteredTrips = useMemo(() => {
    if (!searchQuery.trim()) return trips
    const q = searchQuery.toLowerCase()
    return trips.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q))
    )
  }, [trips, searchQuery])

  const handleDeleteConfirm = async () => {
    if (!tripToDelete) return
    setIsDeleting(true)
    try {
      await deleteTrip(tripToDelete)
      setTripToDelete(null)
    } catch (err) {
      console.error('Failed to delete trip', err)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header with Title and Create CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#14243A] tracking-tight">My Trips</h1>
          <p className="text-sm text-muted mt-1">
            Manage your personalized itineraries, dates, and travel budgets
          </p>
        </div>

        <Link href="/trips/new">
          <Button size="md" variant="primary" className="font-bold shadow-md">
            <Plus className="h-4 w-4 mr-1.5" />
            <span>Create New Trip</span>
          </Button>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAE5DA] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {STATUS_FILTERS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setSelectedStatus(tab.value)}
              className={`
                px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap
                ${selectedStatus === tab.value
                  ? 'bg-[#14243A] text-white shadow-xs'
                  : 'bg-[#F1EDE4] text-muted hover:bg-slate-200'
                }
              `}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[240px]">
          <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search trips by title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-1.5 rounded-xl border border-[#EAE5DA] text-xs text-[#14243A] placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Trips Grid */}
      {isLoading ? (
        <div className="py-20 flex justify-center">
          <Spinner size="lg" label="Loading your travel adventures..." />
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center space-y-2">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
          <h3 className="text-base font-bold text-red-900">Failed to load trips</h3>
          <p className="text-sm text-red-700">{error.message || 'Please check your connection.'}</p>
          <Button size="sm" variant="secondary" onClick={() => mutate()} className="mt-3">
            Try Again
          </Button>
        </div>
      ) : filteredTrips.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#EAE5DA] p-12 text-center shadow-xs">
          <EmptyState
            icon={<Plane className="h-10 w-10 text-primary-500" />}
            title={searchQuery ? 'No matching trips found' : 'No trips yet'}
            description={
              searchQuery
                ? `No trips match the search "${searchQuery}". Try a different filter or search term.`
                : 'Start organizing your upcoming journey with day-by-day itineraries.'
            }
            action={
              <Link href="/trips/new">
                <Button size="md" variant="primary">
                  <Plus className="h-4 w-4 mr-1" />
                  Create Trip
                </Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTrips.map((trip) => {
            const duration = tripDurationDays(trip.startDate, trip.endDate)
            return (
              <div
                key={trip.id}
                className="bg-white rounded-2xl border border-[#EAE5DA]/90 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tripStatus={trip.status}>{trip.status}</Badge>
                    <span className="text-xs font-semibold text-muted">
                      {duration} Days
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-[#14243A] hover:text-[#14243A] transition-colors line-clamp-2">
                      <Link href={`/trips/${trip.id}`}>{trip.title}</Link>
                    </h3>
                    {trip.description && (
                      <p className="text-sm text-muted mt-1 line-clamp-2 leading-relaxed">
                        {trip.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[#EAE5DA] flex items-center justify-between text-xs text-muted font-medium">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-muted" />
                      <span>
                        {formatDisplayDate(trip.startDate)} – {formatDisplayDate(trip.endDate)}
                      </span>
                    </div>

                    {trip.totalBudget && (
                      <span className="font-bold text-[#252A31]">
                        {formatAmount(trip.totalBudget, trip.currency)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="bg-[#F8F6F1] px-6 py-3 border-t border-[#EAE5DA] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/trips/${trip.id}/itinerary`}
                      className="text-xs font-bold text-[#14243A] hover:text-[#263F5B] flex items-center gap-1"
                    >
                      <span>Itinerary</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/trips/${trip.id}/budget`}
                      className="inline-flex items-center text-xs font-semibold text-muted hover:text-[#252A31] px-2"
                    >
                      Budget
                    </Link>
                    <Link
                      href={`/trips/${trip.id}/calendar`}
                      className="inline-flex items-center text-xs font-semibold text-muted hover:text-[#252A31] px-2"
                    >
                      Calendar
                    </Link>
                  </div>

                  {trip.myRole && trip.myRole !== 'OWNER' ? (
                    <span className="text-xs font-semibold text-muted">
                      Shared with you · {trip.myRole === 'EDITOR' ? 'Editor' : 'View only'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setTripToDelete(trip.id)}
                      className="text-muted hover:text-red-600 p-1 rounded-md transition-colors"
                      title="Delete Trip"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!tripToDelete}
        onClose={() => setTripToDelete(null)}
        title="Delete Trip"
        description="Are you sure you want to delete this trip? All days, scheduled activities, and budget items will be permanently removed."
        size="sm"
      >
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EAE5DA]">
          <Button
            variant="secondary"
            onClick={() => setTripToDelete(null)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleDeleteConfirm}
            isLoading={isDeleting}
          >
            Delete Trip
          </Button>
        </div>
      </Modal>
    </main>
  )
}
