'use client'

// ============================================================
// AddItemModal Component
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState, useEffect } from 'react'
import { EditConflictNotice } from '@/components/ui/EditConflictNotice'
import { isEditConflict } from '@/lib/api/conflict'
import { useTripLive } from '@/components/trips/TripLive'
import {
  Search,
  Plus,
  Clock,
  DollarSign,
  Star,
  Sparkles,
  Edit3,
  Check,
  MapPin,
  UtensilsCrossed,
  Mountain,
  Landmark,
  ShoppingBag,
  Heart,
  Plane,
} from 'lucide-react'
import type {
  ItineraryDay,
  ItineraryItem,
  Activity,
  ActivityCategory,
  CreateItineraryItemRequest,
  UpdateItineraryItemRequest,
} from '@/types'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { CATEGORY_ICONS } from './ItineraryItemCard'
import { formatAmount } from '@/lib/utils/budget'

interface AddItemModalProps {
  isOpen: boolean
  onClose: () => void
  day: ItineraryDay | null
  itemToEdit?: ItineraryItem | null
  currency?: string
  onSave: (itemData: CreateItineraryItemRequest | UpdateItineraryItemRequest) => Promise<void>
}

const CATEGORIES: ActivityCategory[] = [
  'SIGHTSEEING',
  'FOOD',
  'ADVENTURE',
  'CULTURE',
  'SHOPPING',
  'WELLNESS',
  'TRANSPORT',
  'OTHER',
]

export function AddItemModal({
  isOpen,
  onClose,
  day,
  itemToEdit,
  currency = 'USD',
  onSave,
}: AddItemModalProps) {
  const isEditing = !!itemToEdit

  const [activeTab, setActiveTab] = useState<'search' | 'custom'>(isEditing ? 'custom' : 'search')

  // Search tab state
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL')
  const [activities, setActivities] = useState<Activity[]>([])
  const [isSearching, setIsSearching] = useState(false)

  // Form fields
  const [activityId, setActivityId] = useState<string | undefined>(undefined)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<ActivityCategory>('OTHER')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [durationMinutes, setDurationMinutes] = useState<string>('')
  const [estimatedCost, setEstimatedCost] = useState<string>('')
  const [notes, setNotes] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')

  // Validation & Loading
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  // Set when someone else saved this activity first; the form and its text stay as they are
  const [conflict, setConflict] = useState<string | null>(null)

  // Let others see which activity I'm editing (informational only)
  const { setEditing } = useTripLive()
  const editingId = isOpen ? itemToEdit?.id ?? null : null
  useEffect(() => {
    setEditing(editingId)
    return () => setEditing(null)
  }, [editingId, setEditing])

  // Populate when editing or opening and start each edit session clean
  const modalSyncKey = isOpen ? `open:${itemToEdit?.id ?? 'new'}:${itemToEdit?.updatedAt ?? ''}` : 'closed'
  const [prevModalSyncKey, setPrevModalSyncKey] = useState('')
  if (modalSyncKey !== prevModalSyncKey) {
    setPrevModalSyncKey(modalSyncKey)
    if (isOpen) {
      setConflict(null)
    }
    if (itemToEdit) {
      setActiveTab('custom')
      setActivityId(itemToEdit.activityId ?? undefined)
      setTitle(itemToEdit.title || '')
      setDescription(itemToEdit.description || '')
      setCategory(itemToEdit.category || 'OTHER')
      setStartTime(itemToEdit.startTime || '')
      setEndTime(itemToEdit.endTime || '')
      setDurationMinutes(itemToEdit.durationMinutes ? String(itemToEdit.durationMinutes) : '')
      setEstimatedCost(itemToEdit.estimatedCost ? String(itemToEdit.estimatedCost) : '')
      setNotes(itemToEdit.notes || '')
      setLatitude(itemToEdit.latitude ?? '')
      setLongitude(itemToEdit.longitude ?? '')
    } else {
      setActiveTab('search')
      setActivityId(undefined)
      setTitle('')
      setDescription('')
      setCategory('SIGHTSEEING')
      setStartTime('')
      setEndTime('')
      setDurationMinutes('')
      setEstimatedCost('')
      setNotes('')
      setLatitude('')
      setLongitude('')
      setFormErrors({})
    }
  }

  // Search activities on query/filter change
  useEffect(() => {
    if (!isOpen || activeTab !== 'search') return

    const fetchActivities = async () => {
      setIsSearching(true)
      try {
        const catParam = selectedCategoryFilter !== 'ALL' ? `&category=${selectedCategoryFilter}` : ''
        const qParam = searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''

        const targetCityId = day?.city?.id || day?.cityId
        let url = `/api/activities?limit=30${catParam}${qParam}`
        if (targetCityId) {
          url = `/api/cities/${targetCityId}/activities?limit=30${catParam}${qParam}`
        }

        const res = await fetch(url)
        const json = await res.json()
        if (json.data?.activities) {
          setActivities(json.data.activities)
        }
      } catch {
        // Fallback
      } finally {
        setIsSearching(false)
      }
    }

    const timer = setTimeout(fetchActivities, 250)
    return () => clearTimeout(timer)
  }, [isOpen, activeTab, searchQuery, selectedCategoryFilter, day?.city?.id, day?.cityId])

  // Pre-fill form from selected activity
  const handleSelectActivity = (act: Activity) => {
    setActivityId(act.id)
    setTitle(act.name)
    setDescription(act.description || '')
    setCategory(act.category)
    setDurationMinutes(act.durationMinutes ? String(act.durationMinutes) : '60')
    setEstimatedCost(act.estimatedCost ? String(act.estimatedCost) : '0')
    setActiveTab('custom')
  }

  // Validate form
  const validate = (): boolean => {
    const errors: Record<string, string> = {}

    if (!title.trim()) {
      errors.title = 'Title is required'
    } else if (title.length > 200) {
      errors.title = 'Title must be 200 characters or fewer'
    }

    if (startTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
      errors.startTime = 'Start time must be in HH:MM (24-hour) format'
    }

    if (endTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)) {
      errors.endTime = 'End time must be in HH:MM (24-hour) format'
    }

    if (startTime && endTime && startTime >= endTime) {
      errors.endTime = 'End time must be after start time'
    }

    if (estimatedCost && (isNaN(Number(estimatedCost)) || Number(estimatedCost) < 0)) {
      errors.estimatedCost = 'Cost must be a positive number'
    }

    if (durationMinutes && (isNaN(Number(durationMinutes)) || Number(durationMinutes) <= 0)) {
      errors.durationMinutes = 'Duration must be a positive number'
    }

    const lat = Number(latitude)
    const lng = Number(longitude)
    if (Boolean(latitude) !== Boolean(longitude)) {
      errors.longitude = 'Enter both latitude and longitude, or leave both empty'
    } else if (latitude && (isNaN(lat) || lat < -90 || lat > 90)) {
      errors.latitude = 'Latitude must be between -90 and 90'
    } else if (longitude && (isNaN(lng) || lng < -180 || lng > 180)) {
      errors.longitude = 'Longitude must be between -180 and 180'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Handle submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void submit(false)
  }

  /** overwrite = the user chose "Overwrite with mine" after a conflict: skip the version check */
  const submit = async (overwrite: boolean) => {
    if (!validate()) return

    setIsSubmitting(true)
    setConflict(null)
    try {
      const payload: CreateItineraryItemRequest & { ifUpdatedAt?: string } = {
        activityId: activityId || undefined,
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
        durationMinutes: durationMinutes ? parseInt(durationMinutes, 10) : undefined,
        estimatedCost: estimatedCost ? parseFloat(estimatedCost) : undefined,
        currency,
        notes: notes.trim() || undefined,
        latitude: latitude ? parseFloat(latitude) : undefined,
        longitude: longitude ? parseFloat(longitude) : undefined,
        // the version this form was opened on
        ...(isEditing && !overwrite && itemToEdit?.updatedAt ? { ifUpdatedAt: itemToEdit.updatedAt } : {}),
      }

      await onSave(payload)
      onClose()
    } catch (err: unknown) {
      if (isEditConflict(err)) {
        setConflict(err.message)
        return
      }
      const msg = err instanceof Error ? err.message : 'Failed to save activity'
      setFormErrors({ submit: msg })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Activity' : `Add Activity to Day ${day?.dayNumber || ''}`}
      description={
        isEditing
          ? 'Update the activity details, scheduled times, or estimated cost.'
          : day?.city
          ? `Discover top activities in ${day.city.name} or create a custom plan.`
          : 'Discover activities or create a custom plan for this day.'
      }
      size="xl"
    >
      <div className="space-y-4">
        {/* Navigation Tabs */}
        {!isEditing && (
          <div className="flex border-b border-[#EAE5DA] gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('search')}
              className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'search'
                  ? 'border-[#14243A] text-[#14243A]'
                  : 'border-transparent text-muted hover:text-[#14243A]'
              }`}
            >
              <Search className="h-4 w-4" />
              <span>Search Activities</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('custom')}
              className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'custom'
                  ? 'border-[#14243A] text-[#14243A]'
                  : 'border-transparent text-muted hover:text-[#14243A]'
              }`}
            >
              <Edit3 className="h-4 w-4" />
              <span>Custom Activity</span>
            </button>
          </div>
        )}

        {/* TAB 1: Search Activities */}
        {activeTab === 'search' && !isEditing && (
          <div className="space-y-4">
            {/* Search Input & Category Pills */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search activities${day?.city ? ` in ${day.city.name}` : ''}...`}
                  className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-[#EAE5DA] focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              {/* Category Filter Horizontal Scroll */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter('ALL')}
                  className={`px-3 py-1 rounded-full font-medium transition-colors shrink-0 ${
                    selectedCategoryFilter === 'ALL'
                      ? 'bg-[#14243A] text-white'
                      : 'bg-[#F1EDE4] text-muted hover:bg-slate-200'
                  }`}
                >
                  All Categories
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-full font-medium transition-colors shrink-0 ${
                      selectedCategoryFilter === cat
                        ? 'bg-[#14243A] text-white'
                        : 'bg-[#F1EDE4] text-muted hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Activities List */}
            <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
              {isSearching ? (
                <div className="py-12 text-center text-xs text-muted">Searching activities...</div>
              ) : activities.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#252A31]">No activities found</p>
                  <p className="text-sm text-muted max-w-xs mx-auto">
                    Try searching with another keyword or category, or switch to the Custom tab to enter your own.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setActiveTab('custom')}
                    className="mt-2 text-xs"
                  >
                    Create Custom Activity
                  </Button>
                </div>
              ) : (
                activities.map((act) => {
                  const CatIcon = CATEGORY_ICONS[act.category] || MapPin
                  return (
                    <div
                      key={act.id}
                      className="group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-[#EAE5DA]/90 hover:border-primary-300 hover:bg-[#F8F6F1] transition-all"
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        {act.imageUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={act.imageUrl}
                            alt={act.name}
                            className="h-12 w-12 rounded-lg object-cover shrink-0 border border-[#EAE5DA]"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-lg bg-primary-100 text-[#263F5B] flex items-center justify-center font-bold text-sm shrink-0">
                            <CatIcon className="h-6 w-6 text-[#14243A]" />
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-[#14243A] group-hover:text-[#14243A] transition-colors line-clamp-2">
                              {act.name}
                            </h4>
                            {act.rating && (
                              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-800 bg-[#C6A66B]/15 px-1.5 py-0.5 rounded border border-amber-200">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                                {parseFloat(act.rating).toFixed(1)}
                              </span>
                            )}
                          </div>

                          {act.description && (
                            <p className="text-sm text-muted line-clamp-2 mt-0.5">
                              {act.description}
                            </p>
                          )}

                          <div className="flex items-center gap-3 mt-1.5 text-xs text-muted">
                            <Badge activityCategory={act.category} className="text-xs py-0 px-1.5">
                              {act.category}
                            </Badge>
                            {act.durationMinutes && (
                              <span>⏱ {act.durationMinutes}m</span>
                            )}
                            {act.estimatedCost && parseFloat(act.estimatedCost) > 0 ? (
                              <span className="font-semibold text-[#4D5D4C]">
                                {formatAmount(act.estimatedCost, act.currency || 'USD')}
                              </span>
                            ) : (
                              <span className="text-muted">Free</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        onClick={() => handleSelectActivity(act)}
                        className="h-8 text-xs shrink-0 self-end sm:self-center font-semibold"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Select
                      </Button>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Custom / Activity Details Form */}
        {(activeTab === 'custom' || isEditing) && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {conflict && (
              <EditConflictNotice
                message={conflict}
                busy={isSubmitting}
                onOverwrite={() => void submit(true)}
                onDiscard={onClose}
              />
            )}
            {formErrors.submit && (
              <div className="p-3 text-sm bg-red-50 text-red-700 rounded-lg border border-red-200">
                {formErrors.submit}
              </div>
            )}

            {/* Title */}
            <Input
              label="Activity Title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Visit Senso-ji Temple or Ramen Dinner"
              error={formErrors.title}
              required
            />

            {/* Category & Duration Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-[#252A31]">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                  className="w-full rounded-lg border border-[#EAE5DA] bg-white px-3 py-2 text-sm text-[#14243A] focus:ring-2 focus:ring-primary-500 focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Duration (minutes)"
                type="number"
                min="1"
                max="1440"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                placeholder="e.g. 90"
                error={formErrors.durationMinutes}
                hint="Estimated time needed in minutes"
              />
            </div>

            {/* Times Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Start Time (optional)"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                error={formErrors.startTime}
              />

              <Input
                label="End Time (optional)"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                error={formErrors.endTime}
              />
            </div>

            {/* Cost & Currency */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={`Estimated Cost (${currency})`}
                type="number"
                step="0.01"
                min="0"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                placeholder="0.00"
                error={formErrors.estimatedCost}
                hint="Auto-creates a linked Budget item"
              />

              <Textarea
                label="Short Description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description or highlight..."
              />
            </div>

            {/* Map Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Latitude (optional)"
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="e.g. 35.6586"
                error={formErrors.latitude}
                hint="Pins this activity on the trip map"
              />

              <Input
                label="Longitude (optional)"
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="e.g. 139.7454"
                error={formErrors.longitude}
              />
            </div>

            {/* Notes */}
            <Textarea
              label="Personal Notes / Booking Details"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Reservation under Dhruv at 7:30 PM, cash only..."
            />

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EAE5DA]">
              <Button variant="secondary" type="button" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" isLoading={isSubmitting} className="font-semibold">
                <Check className="h-4 w-4" />
                {isEditing ? 'Save Changes' : 'Add to Day'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  )
}
