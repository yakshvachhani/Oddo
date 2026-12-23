'use client'

// ============================================================
// DayTimeline — Day 1..N Tabs + Morning/Afternoon/Evening Slots
// Supports native HTML5 drag-and-drop within a day AND across
// day tabs/slots with automatic timestamp recalculation.
// ============================================================

import React, { useState } from 'react'
import {
  Clock,
  GripVertical,
  MapPin,
  Plus,
  Trash2,
  Edit3,
  Sun,
  Sunset,
  Moon,
  X,
  ArrowRightLeft,
} from 'lucide-react'
import type {
  PlaceCategory,
  TimeSlot,
  TripActivity,
  TripDay,
} from '@/types/trip'
import { SLOT_META, TIME_SLOTS } from './itineraryUtils'

interface DayTimelineProps {
  days: TripDay[]
  activeDayId: string
  highlightedActivityId?: string | null
  onSelectDay: (dayId: string) => void
  onSelectActivity: (activityId: string) => void
  onMoveActivity: (params: {
    activityId: string
    sourceDayId: string
    targetDayId: string
    targetSlot: TimeSlot
    targetIndex?: number
  }) => void
  onUpsertActivity: (
    dayId: string,
    activity: Omit<TripActivity, 'id' | 'dayId' | 'sortOrder'> & { id?: string }
  ) => void
  onDeleteActivity: (dayId: string, activityId: string) => void
}

const SLOT_ICONS: Record<TimeSlot, typeof Sun> = {
  MORNING: Sun,
  AFTERNOON: Sunset,
  EVENING: Moon,
}

const CATEGORY_COLORS: Record<PlaceCategory, string> = {
  HOTEL: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  RESTAURANT: 'bg-amber-100 text-amber-800 border-amber-200',
  ATTRACTION: 'bg-blue-100 text-blue-700 border-blue-200',
  TRANSIT: 'bg-slate-200 text-slate-700 border-slate-300',
  SHOPPING: 'bg-pink-100 text-pink-700 border-pink-200',
  NATURE: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  OTHER: 'bg-gray-100 text-gray-700 border-gray-200',
}

const CATEGORIES: PlaceCategory[] = [
  'ATTRACTION',
  'RESTAURANT',
  'HOTEL',
  'NATURE',
  'SHOPPING',
  'TRANSIT',
  'OTHER',
]

type DragPayload = {
  activityId: string
  sourceDayId: string
}

export function DayTimeline({
  days,
  activeDayId,
  highlightedActivityId,
  onSelectDay,
  onSelectActivity,
  onMoveActivity,
  onUpsertActivity,
  onDeleteActivity,
}: DayTimelineProps) {
  const activeDay = days.find((d) => d.id === activeDayId) ?? days[0]

  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null)
  const [dragOverSlot, setDragOverSlot] = useState<TimeSlot | null>(null)
  const [dragOverDayId, setDragOverDayId] = useState<string | null>(null)

  // Add/Edit Activity modal state
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingActivity, setEditingActivity] = useState<TripActivity | null>(null)
  const [editorSlot, setEditorSlot] = useState<TimeSlot>('MORNING')
  const [formTitle, setFormTitle] = useState('')
  const [formCategory, setFormCategory] = useState<PlaceCategory>('ATTRACTION')
  const [formDuration, setFormDuration] = useState('90')
  const [formCost, setFormCost] = useState('0')
  const [formAddress, setFormAddress] = useState('')
  const [formNotes, setFormNotes] = useState('')

  const openAddModal = (slot: TimeSlot) => {
    setEditingActivity(null)
    setEditorSlot(slot)
    setFormTitle('')
    setFormCategory('ATTRACTION')
    setFormDuration('90')
    setFormCost('0')
    setFormAddress('')
    setFormNotes('')
    setEditorOpen(true)
  }

  const openEditModal = (activity: TripActivity) => {
    setEditingActivity(activity)
    setEditorSlot(activity.slot)
    setFormTitle(activity.title)
    setFormCategory(activity.category)
    setFormDuration(String(activity.durationMinutes))
    setFormCost(String(activity.estimatedCostUsd))
    setFormAddress(activity.address ?? '')
    setFormNotes(activity.notes ?? '')
    setEditorOpen(true)
  }

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeDay || !formTitle.trim()) return

    onUpsertActivity(activeDay.id, {
      id: editingActivity?.id,
      title: formTitle.trim(),
      description: editingActivity?.description,
      category: formCategory,
      slot: editorSlot,
      startTime: editingActivity?.startTime ?? '09:00',
      endTime: editingActivity?.endTime ?? '10:30',
      durationMinutes: Math.max(15, parseInt(formDuration, 10) || 60),
      estimatedCostUsd: Math.max(0, parseFloat(formCost) || 0),
      address: formAddress.trim() || undefined,
      coordinates: editingActivity?.coordinates,
      rating: editingActivity?.rating,
      notes: formNotes.trim() || undefined,
      source: editingActivity?.source ?? 'MANUAL',
    })
    setEditorOpen(false)
  }

  if (!activeDay) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
        No itinerary days yet. Create a trip to start planning!
      </div>
    )
  }

  const handleDropOnSlot = (slot: TimeSlot, targetIndex?: number) => {
    if (!dragPayload) return
    onMoveActivity({
      activityId: dragPayload.activityId,
      sourceDayId: dragPayload.sourceDayId,
      targetDayId: activeDay.id,
      targetSlot: slot,
      targetIndex,
    })
    setDragPayload(null)
    setDragOverSlot(null)
  }

  const handleDropOnDayTab = (targetDayId: string) => {
    if (!dragPayload || targetDayId === dragPayload.sourceDayId) {
      setDragOverDayId(null)
      return
    }
    onMoveActivity({
      activityId: dragPayload.activityId,
      sourceDayId: dragPayload.sourceDayId,
      targetDayId,
      targetSlot: 'MORNING',
    })
    setDragPayload(null)
    setDragOverDayId(null)
    onSelectDay(targetDayId)
  }

  return (
    <div className="space-y-4">
      {/* Day 1..N Tabs (also valid cross-day drop targets!) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {days.map((day) => {
          const isActive = day.id === activeDay.id
          const isDropTarget = dragOverDayId === day.id
          return (
            <button
              key={day.id}
              type="button"
              onClick={() => onSelectDay(day.id)}
              onDragOver={(e) => {
                if (!dragPayload) return
                e.preventDefault()
                setDragOverDayId(day.id)
              }}
              onDragLeave={() => setDragOverDayId(null)}
              onDrop={(e) => {
                e.preventDefault()
                handleDropOnDayTab(day.id)
              }}
              className={`shrink-0 px-3.5 py-2 rounded-xl border text-left transition-all ${
                isDropTarget
                  ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-300'
                  : isActive
                  ? 'border-primary-600 bg-primary-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-primary-300'
              }`}
            >
              <div className="text-xs font-bold leading-tight">Day {day.dayNumber}</div>
              <div className={`text-[10px] ${isActive ? 'text-primary-100' : 'text-slate-400'}`}>
                {day.cityLabel || day.date} · {day.activities.length} stops
              </div>
            </button>
          )
        })}
      </div>

      {/* Drag Hint */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
        <span className="inline-flex items-center gap-1">
          <ArrowRightLeft className="h-3.5 w-3.5 text-primary-500" />
          Drag activities to reorder slots or drop onto another Day tab to move across days.
        </span>
        <span className="font-medium text-slate-600">{activeDay.date}</span>
      </div>

      {/* Morning / Afternoon / Evening Sections */}
      <div className="space-y-4">
        {TIME_SLOTS.map((slot) => {
          const meta = SLOT_META[slot]
          const SlotIcon = SLOT_ICONS[slot]
          const slotItems = activeDay.activities
            .filter((a) => a.slot === slot)
            .sort((a, b) => a.sortOrder - b.sortOrder)
          const isDropZoneActive = dragOverSlot === slot

          return (
            <section
              key={slot}
              onDragOver={(e) => {
                if (!dragPayload) return
                e.preventDefault()
                setDragOverSlot(slot)
              }}
              onDragLeave={() => setDragOverSlot(null)}
              onDrop={(e) => {
                e.preventDefault()
                handleDropOnSlot(slot)
              }}
              className={`rounded-2xl border bg-white p-4 transition-all ${
                isDropZoneActive
                  ? 'border-primary-500 bg-primary-50/40 ring-2 ring-primary-200'
                  : 'border-slate-200 shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                    <SlotIcon className="h-4 w-4 text-amber-500" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{meta.label}</h3>
                    <p className="text-[11px] text-slate-400">{meta.rangeLabel}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openAddModal(slot)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg border border-primary-200/70"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Stop
                </button>
              </div>

              {slotItems.length === 0 ? (
                <div className="py-5 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl mt-3">
                  Drop an activity here or click &quot;Add Stop&quot; for {meta.label.toLowerCase()}.
                </div>
              ) : (
                <div className="space-y-2.5 mt-3">
                  {slotItems.map((act, idx) => {
                    const isHighlighted = highlightedActivityId === act.id
                    return (
                      <div
                        key={act.id}
                        draggable
                        onDragStart={() =>
                          setDragPayload({ activityId: act.id, sourceDayId: activeDay.id })
                        }
                        onDragEnd={() => {
                          setDragPayload(null)
                          setDragOverSlot(null)
                          setDragOverDayId(null)
                        }}
                        onDragOver={(e) => {
                          if (!dragPayload) return
                          e.preventDefault()
                        }}
                        onDrop={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleDropOnSlot(slot, idx)
                        }}
                        onClick={() => onSelectActivity(act.id)}
                        className={`group rounded-xl border p-3 flex items-start gap-2.5 cursor-pointer transition-all ${
                          isHighlighted
                            ? 'border-primary-600 bg-primary-50/70 ring-2 ring-primary-200 shadow-sm'
                            : 'border-slate-200 bg-slate-50/40 hover:border-primary-300 hover:bg-white'
                        }`}
                      >
                        <span
                          className="mt-0.5 text-slate-300 group-hover:text-slate-500 cursor-grab shrink-0"
                          title="Drag to reorder"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[10px] font-bold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200 shrink-0">
                                #{act.sortOrder + 1}
                              </span>
                              <h4 className="text-sm font-bold text-slate-900 truncate">
                                {act.title}
                              </h4>
                            </div>

                            <span className="text-xs font-semibold text-emerald-700 shrink-0">
                              {act.estimatedCostUsd > 0 ? `$${act.estimatedCostUsd}` : 'Free'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${CATEGORY_COLORS[act.category]}`}
                            >
                              {act.category}
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                              <Clock className="h-3 w-3 text-primary-500" />
                              {act.startTime} – {act.endTime} ({act.durationMinutes}m)
                            </span>
                            {act.coordinates && (
                              <span className="inline-flex items-center gap-0.5 text-slate-400">
                                <MapPin className="h-3 w-3" />
                                Pinned
                              </span>
                            )}
                          </div>

                          {act.notes && (
                            <p className="text-[11px] italic text-slate-500 line-clamp-1">
                              Note: {act.notes}
                            </p>
                          )}
                        </div>

                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openEditModal(act)}
                            aria-label={`Edit ${act.title}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteActivity(activeDay.id, act.id)}
                            aria-label={`Delete ${act.title}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          )
        })}
      </div>

      {/* Inline Activity Editor Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {editingActivity ? 'Edit Activity' : `Add ${SLOT_META[editorSlot].label} Activity`}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditor} className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Coffee & pastry walk"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Time Slot</label>
                  <select
                    value={editorSlot}
                    onChange={(e) => setEditorSlot(e.target.value as TimeSlot)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {TIME_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {SLOT_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as PlaceCategory)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    value={formDuration}
                    onChange={(e) => setFormDuration(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Est. Cost (USD)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={formCost}
                    onChange={(e) => setFormCost(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address (Optional)</label>
                <input
                  type="text"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Custom Notes</label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-bold rounded-xl bg-primary-600 text-white hover:bg-primary-700"
                >
                  {editingActivity ? 'Save Activity' : 'Add Activity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
