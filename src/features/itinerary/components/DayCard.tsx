'use client'

// ============================================================
// DayCard Component
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import { EditConflictNotice } from '@/components/ui/EditConflictNotice'
import { isEditConflict } from '@/lib/api/conflict'
import React, { useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  MapPin,
  ChevronDown,
  ChevronUp,
  Plus,
  StickyNote,
  Check,
  Search,
  X,
  Sparkles,
} from 'lucide-react'
import type { ItineraryDay, ItineraryItem, City } from '@/types'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ItineraryItemCard } from './ItineraryItemCard'
import { formatDisplayDate, formatLongDate } from '@/lib/utils/date'
import { formatAmount } from '@/lib/utils/budget'
import type { ScheduleWarning } from '@/lib/trips/scheduleWarnings'

interface DayCardProps {
  day: ItineraryDay
  /** Schedule advice (overlaps, short gaps, overfull day) */
  warnings?: ScheduleWarning[]
  currency?: string
  isExpanded?: boolean
  onToggleExpand?: () => void
  onAddActivity: (day: ItineraryDay) => void
  onEditActivity: (day: ItineraryDay, item: ItineraryItem) => void
  onDeleteActivity: (dayId: string, itemId: string) => Promise<void>
  onReorderActivities: (dayId: string, reordered: ItineraryItem[]) => Promise<void>
  onUpdateDay: (dayId: string, updates: { cityId?: string | null; notes?: string | null }) => Promise<void>
  readOnly?: boolean
}

export function DayCard({
  day,
  warnings = [],
  currency = 'USD',
  isExpanded = true,
  onToggleExpand,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onReorderActivities,
  onUpdateDay,
  readOnly = false,
}: DayCardProps) {
  const [isCityModalOpen, setIsCityModalOpen] = useState(false)
  const [citySearchQuery, setCitySearchQuery] = useState('')
  const [availableCities, setAvailableCities] = useState<City[]>([])
  const [isSearchingCities, setIsSearchingCities] = useState(false)

  // Day notes state
  const [isEditingNotes, setIsEditingNotes] = useState(false)
  const [notesText, setNotesText] = useState(day.notes || '')
  const [isSavingNotes, setIsSavingNotes] = useState(false)
  // The day's version when editing started; sent so we never silently overwrite someone else's change
  const [notesBaseVersion, setNotesBaseVersion] = useState<string | undefined>(undefined)
  const [notesConflict, setNotesConflict] = useState<string | null>(null)
  const [dayError, setDayError] = useState<string | null>(null)

  // Total cost for this day
  const dayTotalCost = day.items.reduce((sum, item) => {
    return sum + (item.estimatedCost ? parseFloat(item.estimatedCost) : 0)
  }, 0)

  // Fetch cities when modal opens
  const openCityPicker = async () => {
    setIsCityModalOpen(true)
    setIsSearchingCities(true)
    try {
      const res = await fetch(`/api/cities?q=${encodeURIComponent(citySearchQuery)}&limit=30`)
      const json = await res.json()
      if (json.data?.cities) {
        setAvailableCities(json.data.cities)
      }
    } catch {
      // Fallback
    } finally {
      setIsSearchingCities(false)
    }
  }

  // Handle city search input
  const handleCitySearch = async (q: string) => {
    setCitySearchQuery(q)
    setIsSearchingCities(true)
    try {
      const res = await fetch(`/api/cities?q=${encodeURIComponent(q)}&limit=30`)
      const json = await res.json()
      if (json.data?.cities) {
        setAvailableCities(json.data.cities)
      }
    } catch {
      // Fallback
    } finally {
      setIsSearchingCities(false)
    }
  }

  // Select a city
  const handleSelectCity = async (city: City | null) => {
    setDayError(null)
    try {
      await onUpdateDay(day.id, { cityId: city?.id ?? null, ...(day.updatedAt ? { ifUpdatedAt: day.updatedAt } : {}) })
      setIsCityModalOpen(false)
    } catch (err) {
      setIsCityModalOpen(false)
      // The page has already refreshed to their version, so choosing again will work
      setDayError(isEditConflict(err) ? err.message : err instanceof Error ? err.message : 'Could not change the city.')
    }
  }

  // Save notes
  const handleSaveNotes = async (overwrite = false) => {
    setIsSavingNotes(true)
    setNotesConflict(null)
    try {
      await onUpdateDay(day.id, {
        notes: notesText.trim() || null,
        ...(!overwrite && notesBaseVersion ? { ifUpdatedAt: notesBaseVersion } : {}),
      })
      setIsEditingNotes(false)
    } catch (err) {
      if (isEditConflict(err)) setNotesConflict(err.message) // keep the form and the text
      else setDayError(err instanceof Error ? err.message : 'Could not save the note.')
    } finally {
      setIsSavingNotes(false)
    }
  }

  // Reordering helpers
  const handleMoveUp = async (itemId: string) => {
    const idx = day.items.findIndex((it) => it.id === itemId)
    if (idx <= 0) return
    const newItems = [...day.items]
    const temp = newItems[idx - 1]
    newItems[idx - 1] = newItems[idx]
    newItems[idx] = temp
    await onReorderActivities(day.id, newItems)
  }

  const handleMoveDown = async (itemId: string) => {
    const idx = day.items.findIndex((it) => it.id === itemId)
    if (idx < 0 || idx >= day.items.length - 1) return
    const newItems = [...day.items]
    const temp = newItems[idx + 1]
    newItems[idx + 1] = newItems[idx]
    newItems[idx] = temp
    await onReorderActivities(day.id, newItems)
  }

  return (
    <div className="rounded-2xl border border-[#EAE5DA]/90 bg-white shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
      {/* Header Container */}
      <div
        className={`
          flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5
          cursor-pointer select-none transition-colors border-b
          ${isExpanded ? 'bg-[#F8F6F1]/70 border-[#EAE5DA]/80' : 'bg-white border-transparent hover:bg-[#F8F6F1]/50'}
        `}
        onClick={onToggleExpand}
      >
        {/* Left: Day Badge + Date + City */}
        <div className="flex items-start sm:items-center gap-3">
          {/* Day number badge */}
          <div className="flex flex-col items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-primary-600 to-primary-700 text-white font-bold shadow-sm shrink-0">
            <span className="text-xs uppercase tracking-wider text-primary-100 font-semibold">Day</span>
            <span className="text-base leading-none">{day.dayNumber}</span>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[#14243A]">
                {formatLongDate(day.date)}
              </h3>
              <span className="hidden sm:inline text-xs text-muted font-medium">
                ({formatDisplayDate(day.date)})
              </span>
            </div>

            {/* City Tag */}
            <div className="mt-1 flex items-center gap-2">
              {day.city ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#263F5B] bg-[#F8F6F1] px-2.5 py-0.5 rounded-full border border-primary-200/60">
                  <MapPin className="h-3 w-3 text-[#14243A]" />
                  {day.city.name}, {day.city.country}
                </span>
              ) : (
                !readOnly && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted font-normal">
                    <MapPin className="h-3 w-3" />
                    No city assigned
                  </span>
                )
              )}
            </div>
          </div>
        </div>

        {/* Right: Stats + Quick Actions + Chevron */}
        <div
          className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-3"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Day metrics */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            {warnings.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5" />
                {warnings.length} {warnings.length === 1 ? 'warning' : 'warnings'}
              </span>
            )}
            <span className="bg-[#F1EDE4] text-[#252A31] px-2.5 py-1 rounded-lg border border-[#EAE5DA]/60">
              {day.items.length} {day.items.length === 1 ? 'activity' : 'activities'}
            </span>

            {dayTotalCost > 0 && (
              <span className="bg-[#879786]/15 text-[#4D5D4C] px-2.5 py-1 rounded-lg border border-emerald-200/60 font-semibold">
                {formatAmount(dayTotalCost, currency)}
              </span>
            )}
          </div>

          {/* City Selector Button (if not read-only) */}
          {!readOnly && (
            <Button
              variant="secondary"
              size="sm"
              onClick={openCityPicker}
              className="h-8 text-xs font-medium px-2.5"
              title="Assign city to this day"
            >
              <MapPin className="h-3.5 w-3.5 text-[#14243A]" />
              <span className="sm:hidden">City</span>
              <span className="hidden sm:inline">{day.city ? 'Change City' : 'Set City'}</span>
            </Button>
          )}

          {/* Expand/Collapse Chevron Button */}
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'Collapse day' : 'Expand day'}
            className="p-1.5 rounded-lg text-muted hover:text-[#252A31] hover:bg-slate-200/60 transition-colors"
          >
            {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="p-4 sm:p-6 space-y-5 bg-white">
          {/* Notes Section */}
          <div className="rounded-xl bg-[#F8F6F1]/80 p-3.5 border border-[#EAE5DA]/70">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#252A31]">
                <StickyNote className="h-3.5 w-3.5 text-amber-500" />
                <span>Day Notes & Tips</span>
              </div>
              {!readOnly && !isEditingNotes && (
                <button
                  type="button"
                  onClick={() => {
                    // start from the note as it is now, and remember which version that is
                    setNotesText(day.notes || '')
                    setNotesBaseVersion(day.updatedAt)
                    setNotesConflict(null)
                    setDayError(null)
                    setIsEditingNotes(true)
                  }}
                  className="text-xs font-medium text-[#14243A] hover:text-[#263F5B]"
                >
                  {day.notes ? 'Edit note' : '+ Add note'}
                </button>
              )}
            </div>

            {dayError && (
              <p role="alert" className="mb-2 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-sm text-amber-900">{dayError}</p>
            )}
            {isEditingNotes ? (
              <div className="space-y-2 mt-2">
                {notesConflict && (
                  <EditConflictNotice
                    message={notesConflict}
                    busy={isSavingNotes}
                    onOverwrite={() => void handleSaveNotes(true)}
                    onDiscard={() => {
                      setNotesConflict(null)
                      setIsEditingNotes(false)
                    }}
                  />
                )}
                <textarea
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  placeholder="e.g. Remember to buy train pass in advance; pack sunscreen..."
                  rows={2}
                  maxLength={500}
                  className="w-full text-xs rounded-lg border border-[#EAE5DA] p-2.5 focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNotesText(day.notes || '')
                      setIsEditingNotes(false)
                    }}
                    className="px-2.5 py-1 text-xs text-muted hover:bg-slate-200 rounded-md"
                  >
                    Cancel
                  </button>
                  <Button
                    size="sm"
                    isLoading={isSavingNotes}
                    onClick={() => void handleSaveNotes(false)}
                    className="h-7 text-xs px-3"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save Note
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted leading-relaxed italic">
                {day.notes || (readOnly ? 'No notes for this day.' : 'No notes added yet.')}
              </p>
            )}
          </div>

          {/* Activities List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted">
                Scheduled Activities ({day.items.length})
              </h4>

              {!readOnly && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onAddActivity(day)}
                  className="h-8 text-xs font-semibold text-[#14243A] border-primary-200 hover:bg-[#F8F6F1] px-3"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Activity
                </Button>
              )}
            </div>

            {warnings.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900">
                <p className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Check this day&apos;s schedule
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  {warnings.map((warning, index) => (
                    <li key={index} className="break-words">
                      {warning.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {day.items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#EAE5DA] p-8 text-center bg-[#F8F6F1]/50">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F8F6F1] text-[#14243A] mb-2 shrink-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-[#252A31]">No activities scheduled yet</p>
                <p className="text-sm text-muted mt-1 max-w-xs mx-auto">
                  Start building your itinerary for Day {day.dayNumber} by searching activities or adding a custom spot.
                </p>
                {!readOnly && (
                  <Button
                    size="sm"
                    onClick={() => onAddActivity(day)}
                    className="mt-4 text-xs font-semibold"
                  >
                    <Plus className="h-4 w-4" />
                    Add First Activity
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {day.items.map((item, index) => (
                  <ItineraryItemCard
                    key={item.id}
                    item={item}
                    currency={currency}
                    isFirst={index === 0}
                    isLast={index === day.items.length - 1}
                    onEdit={!readOnly ? (it) => onEditActivity(day, it) : undefined}
                    onDelete={!readOnly ? (itemId) => onDeleteActivity(day.id, itemId) : undefined}
                    onMoveUp={!readOnly ? handleMoveUp : undefined}
                    onMoveDown={!readOnly ? handleMoveDown : undefined}
                    readOnly={readOnly}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* City Selector Modal */}
      <Modal
        isOpen={isCityModalOpen}
        onClose={() => setIsCityModalOpen(false)}
        title={`Assign City for Day ${day.dayNumber}`}
        description="Select the city destination you will be staying in or visiting on this day."
        size="lg"
      >
        <div className="space-y-4">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="text"
              value={citySearchQuery}
              onChange={(e) => handleCitySearch(e.target.value)}
              placeholder="Search cities (e.g. Tokyo, Paris, Rome, Mumbai)..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-[#EAE5DA] focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
          </div>

          {/* Unassign city option */}
          {day.city && (
            <button
              type="button"
              onClick={() => handleSelectCity(null)}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-medium hover:bg-red-100 transition-colors"
            >
              <span>Remove currently assigned city ({day.city.name})</span>
              <X className="h-4 w-4" />
            </button>
          )}

          {/* Cities List */}
          <div className="space-y-2 sm:max-h-72 sm:overflow-y-auto sm:pr-1">
            {isSearchingCities ? (
              <div className="py-8 text-center text-xs text-muted">Searching cities...</div>
            ) : availableCities.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted">
                No cities found matching &quot;{citySearchQuery}&quot;
              </div>
            ) : (
              availableCities.map((city) => {
                const isSelected = (day.city?.id || day.cityId) === city.id
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => handleSelectCity(city)}
                    className={`
                      w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all
                      ${
                        isSelected
                          ? 'border-[#263F5B] bg-[#F8F6F1]/60 ring-2 ring-primary-500/20'
                          : 'border-[#EAE5DA] hover:border-primary-300 hover:bg-[#F8F6F1]'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      {city.imageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={city.imageUrl}
                          alt={city.name}
                          className="h-10 w-10 rounded-lg object-cover shrink-0 border border-[#EAE5DA]"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-primary-100 text-[#263F5B] font-bold flex items-center justify-center text-sm shrink-0">
                          {city.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <h4 className="text-sm font-semibold text-[#14243A]">{city.name}</h4>
                        <p className="text-sm text-muted">{city.country}</p>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#14243A] bg-white px-2.5 py-1 rounded-full border border-primary-200 shadow-sm">
                        <Check className="h-3.5 w-3.5" />
                        Selected
                      </span>
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      </Modal>
    </div>
  )
}
