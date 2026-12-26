'use client'

// ============================================================
// ItineraryBuilder Component
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState } from 'react'
import {
  Calendar as CalendarIcon,
  Plus,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  Search,
  Filter,
  DollarSign,
  MapPin,
} from 'lucide-react'
import type { ItineraryDay, ItineraryItem, CreateItineraryItemRequest, UpdateItineraryItemRequest } from '@/types'
import { useItinerary } from '@/hooks/useItinerary'
import { DayCard } from './DayCard'
import { AddItemModal } from './AddItemModal'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatAmount } from '@/lib/utils/budget'
import { getScheduleWarnings } from '@/lib/trips/scheduleWarnings'

interface ItineraryBuilderProps {
  tripId: string
  currency?: string
  /** Viewers: no add / edit / delete / reorder controls */
  readOnly?: boolean
}

export function ItineraryBuilder({ tripId, currency = 'USD', readOnly = false }: ItineraryBuilderProps) {
  const {
    days,
    isLoading,
    isError,
    error,
    mutate,
    addItem,
    updateItem,
    deleteItem,
    updateDay,
    reorderItems,
  } = useItinerary(tripId)

  // Expand / Collapse state per dayId
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({})

  // Search filter across all days
  const [searchQuery, setSearchQuery] = useState('')

  // Add/Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedDay, setSelectedDay] = useState<ItineraryDay | null>(null)
  const [itemToEdit, setItemToEdit] = useState<ItineraryItem | null>(null)

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3000)
  }

  // Toggle individual day expand
  const handleToggleExpand = (dayId: string) => {
    setExpandedDays((prev) => ({
      ...prev,
      [dayId]: prev[dayId] === undefined ? false : !prev[dayId],
    }))
  }

  // Expand All / Collapse All
  const handleExpandAll = () => {
    const allExpanded: Record<string, boolean> = {}
    days.forEach((d) => {
      allExpanded[d.id] = true
    })
    setExpandedDays(allExpanded)
  }

  const handleCollapseAll = () => {
    const allCollapsed: Record<string, boolean> = {}
    days.forEach((d) => {
      allCollapsed[d.id] = false
    })
    setExpandedDays(allCollapsed)
  }

  // Open add activity modal
  const handleOpenAddModal = (day: ItineraryDay) => {
    setSelectedDay(day)
    setItemToEdit(null)
    setIsModalOpen(true)
  }

  // Open edit activity modal
  const handleOpenEditModal = (day: ItineraryDay, item: ItineraryItem) => {
    setSelectedDay(day)
    setItemToEdit(item)
    setIsModalOpen(true)
  }

  // Handle save from modal
  const handleSaveModal = async (itemData: CreateItineraryItemRequest | UpdateItineraryItemRequest) => {
    if (!selectedDay) return

    if (itemToEdit) {
      await updateItem(selectedDay.id, itemToEdit.id, itemData)
      showToast('Activity updated successfully')
    } else {
      await addItem(selectedDay.id, itemData as CreateItineraryItemRequest)
      showToast('Activity added to itinerary')
    }
  }

  // Delete activity handler
  const handleDeleteActivity = async (dayId: string, itemId: string) => {
    await deleteItem(dayId, itemId)
    showToast('Activity removed from itinerary')
  }

  // Reorder activities handler
  const handleReorderActivities = async (dayId: string, reordered: ItineraryItem[]) => {
    await reorderItems(dayId, reordered)
  }

  // Update day handler (e.g. city or notes)
  const handleUpdateDay = async (
    dayId: string,
    updates: { cityId?: string | null; notes?: string | null }
  ) => {
    await updateDay(dayId, updates)
    showToast('Day details updated')
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center">
        <Spinner size="lg" label="Loading itinerary days..." />
      </div>
    )
  }

  // Error state
  if (isError) {
    return (
      <ErrorState
        title="Could not load itinerary"
        description={error || 'An error occurred while fetching the itinerary.'}
        retry={() => mutate()}
      />
    )
  }

  // Empty state (no days)
  if (!days || days.length === 0) {
    return (
      <EmptyState
        icon={<CalendarIcon className="h-8 w-8 text-primary-500" />}
        title="No itinerary days found"
        description="Your trip dates might not have been configured yet."
        action={
          <Button onClick={() => mutate()} variant="secondary">
            Refresh Itinerary
          </Button>
        }
      />
    )
  }

  // Stats calculation
  const totalActivities = days.reduce((sum, d) => sum + d.items.length, 0)
  const totalEstimatedCost = days.reduce((sum, d) => {
    return sum + d.items.reduce((s, it) => s + (it.estimatedCost ? parseFloat(it.estimatedCost) : 0), 0)
  }, 0)
  const citiesVisited = Array.from(
    new Set(days.filter((d) => d.city?.name).map((d) => d.city?.name))
  )

  // Filtered days if search query is present
  const filteredDays = days.map((d) => {
    if (!searchQuery.trim()) return d
    const q = searchQuery.toLowerCase()
    const matchesDay =
      d.city?.name.toLowerCase().includes(q) ||
      d.notes?.toLowerCase().includes(q) ||
      `day ${d.dayNumber}`.includes(q)
    const matchingItems = d.items.filter(
      (it) =>
        it.title.toLowerCase().includes(q) ||
        it.description?.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q) ||
        it.notes?.toLowerCase().includes(q)
    )

    if (matchesDay) return d
    return { ...d, items: matchingItems }
  }).filter((d) => !searchQuery.trim() || d.items.length > 0 || d.city?.name.toLowerCase().includes(searchQuery.toLowerCase()))

  // From the full days: the search filter must not hide a clash
  const warningsByDay = new Map(days.map((d) => [d.id, getScheduleWarnings(d.items)]))

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed inset-x-4 bottom-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 bg-[#14243A] text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 text-xs font-medium flex items-center gap-2 animate-bounce">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Overview & Controls Banner */}
      <div className="rounded-2xl border border-[#EAE5DA]/80 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left: Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-[#F8F6F1] p-3 rounded-xl border border-[#EAE5DA]/60">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">Trip Length</span>
              <p className="text-lg font-bold text-[#14243A] mt-0.5">{days.length} Days</p>
            </div>

            <div className="bg-[#F8F6F1] p-3 rounded-xl border border-[#EAE5DA]/60">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">Activities</span>
              <p className="text-lg font-bold text-[#14243A] mt-0.5">{totalActivities} Planned</p>
            </div>

            <div className="bg-[#F8F6F1] p-3 rounded-xl border border-[#EAE5DA]/60">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">Destinations</span>
              <p className="text-lg font-bold text-[#14243A] mt-0.5">
                {citiesVisited.length > 0 ? `${citiesVisited.length} Cities` : 'None assigned'}
              </p>
            </div>

            <div className="bg-[#879786]/10 p-3 rounded-xl border border-emerald-200/60">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">Est. Activity Cost</span>
              <p className="text-lg font-bold text-[#4D5D4C] mt-0.5">{formatAmount(totalEstimatedCost, currency)}</p>
            </div>
          </div>

          {/* Right: Quick Tools */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-60">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter activities..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EAE5DA] focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleExpandAll}
                className="h-8 text-xs px-2.5"
                title="Expand all days"
                aria-label="Expand all days"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Expand All</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCollapseAll}
                className="h-8 text-xs px-2.5"
                title="Collapse all days"
                aria-label="Collapse all days"
              >
                <ChevronUp className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Collapse All</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Days List */}
      <div className="space-y-4">
        {filteredDays.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-[#EAE5DA] p-6">
            <Search className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-[#252A31]">No activities match &quot;{searchQuery}&quot;</h3>
            <p className="text-sm text-muted mt-1">Clear your search filter to see all days and activities.</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSearchQuery('')}
              className="mt-3 text-xs"
            >
              Clear Filter
            </Button>
          </div>
        ) : (
          filteredDays.map((day) => (
            <DayCard
              key={day.id}
              day={day}
              warnings={warningsByDay.get(day.id)}
              currency={currency}
              isExpanded={expandedDays[day.id] !== false}
              onToggleExpand={() => handleToggleExpand(day.id)}
              onAddActivity={handleOpenAddModal}
              onEditActivity={handleOpenEditModal}
              onDeleteActivity={handleDeleteActivity}
              onReorderActivities={handleReorderActivities}
              onUpdateDay={handleUpdateDay}
              readOnly={readOnly}
            />
          ))
        )}
      </div>

      {/* Add / Edit Activity Modal */}
      <AddItemModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        day={selectedDay}
        itemToEdit={itemToEdit}
        currency={currency}
        onSave={handleSaveModal}
      />
    </div>
  )
}
