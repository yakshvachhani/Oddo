'use client'

// ============================================================
// TripPlannerPage — Developer 1 Unified Workspace
// ============================================================
// Combines Module A (Trip & Day-Wise Itinerary + Packing Lists),
// Module B (Interactive Map, Route Optimization & Nearby Discovery),
// and Module C (AI Travel Assistant) using clean barrel imports.
// ============================================================

import React, { useMemo, useState } from 'react'
import {
  Calendar,
  Map as MapIcon,
  Sparkles,
  CheckSquare,
  Plus,
  Edit3,
  Trash2,
  MapPin,
  AlertCircle,
  X,
} from 'lucide-react'
import type {
  AISuggestedActivity,
  DistanceUnit,
  TravelMode,
  TripPlan,
} from '@/types/trip'
import {
  DayTimeline,
  PackingChecklist,
  TripFormModal,
  useItineraryState,
} from '@/features/itinerary'
import {
  InteractiveTripMap,
  NearbyDiscoveryPanel,
  RouteMetricsBar,
  computeDayRouteSummary,
} from '@/features/maps'
import { AIPlannerPanel } from '@/features/ai-planner'

type WorkspaceTab = 'PLAN' | 'PACKING' | 'AI'

export function TripPlannerPage() {
  const {
    trips,
    activeTrip,
    setActiveTripId,
    templates,
    isHydrated,
    storageError,
    dismissStorageError,
    createTrip,
    editTrip,
    deleteTrip,
    upsertActivity,
    deleteActivity,
    moveActivity,
    addNearbyPlaceToDay,
    replaceDayWithOptimizedOrder,
    applyAIPlanToTrip,
    addPackingItem,
    togglePackingItem,
    removePackingItem,
    savePackingTemplate,
    applyPackingTemplate,
    deletePackingTemplate,
  } = useItineraryState()

  const [tab, setTab] = useState<WorkspaceTab>('PLAN')
  const [selectedDayId, setSelectedDayId] = useState<string>('')
  const [highlightedActivityId, setHighlightedActivityId] = useState<string | null>(null)
  const [travelMode, setTravelMode] = useState<TravelMode>('DRIVE')
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>('KM')
  const [tripModalOpen, setTripModalOpen] = useState(false)
  const [tripToEdit, setTripToEdit] = useState<TripPlan | null>(null)

  const activeDay = useMemo(() => {
    if (!activeTrip || activeTrip.days.length === 0) return null
    return activeTrip.days.find((d) => d.id === selectedDayId) ?? activeTrip.days[0]
  }, [activeTrip, selectedDayId])

  const routeSummary = useMemo(() => {
    if (!activeDay) return null
    return computeDayRouteSummary(activeDay.id, activeDay.activities, travelMode)
  }, [activeDay, travelMode])

  const highlightedCoords = useMemo(() => {
    if (!activeDay) return activeTrip?.destinations[0]?.coordinates ?? { lat: 35.6762, lng: 139.6503 }
    const hit = activeDay.activities.find((a) => a.id === highlightedActivityId && a.coordinates)
    if (hit?.coordinates) return hit.coordinates
    const firstPin = activeDay.activities.find((a) => a.coordinates)
    if (firstPin?.coordinates) return firstPin.coordinates
    const matchedDest = activeTrip?.destinations.find((d) => d.id === activeDay.destinationId)
    return matchedDest?.coordinates ?? activeTrip?.destinations[0]?.coordinates ?? { lat: 35.6762, lng: 139.6503 }
  }, [activeDay, activeTrip, highlightedActivityId])

  const anchorLabel = useMemo(() => {
    const hit = activeDay?.activities.find((a) => a.id === highlightedActivityId)
    if (hit) return hit.title
    const firstPin = activeDay?.activities.find((a) => a.coordinates)
    if (firstPin) return firstPin.title
    return activeDay?.cityLabel || activeTrip?.destinations[0]?.city || 'Selected city'
  }, [activeDay, activeTrip, highlightedActivityId])

  const handleAddSingleAIActivity = (dayNumber: number, act: AISuggestedActivity) => {
    if (!activeTrip) return
    const targetDay = activeTrip.days[dayNumber - 1] ?? activeTrip.days[0]
    if (!targetDay) return
    upsertActivity(targetDay.id, {
      title: act.title,
      description: act.description,
      category: act.category,
      slot: act.slot,
      startTime: act.startTime,
      endTime: act.endTime,
      durationMinutes: act.durationMinutes,
      estimatedCostUsd: act.estimatedCostUsd,
      coordinates: act.coordinates,
      address: act.address,
      source: 'AI',
    })
    setSelectedDayId(targetDay.id)
    setTab('PLAN')
  }

  if (!isHydrated) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-4 animate-pulse">
        <div className="h-12 w-1/3 bg-slate-200 rounded-xl" />
        <div className="h-64 bg-slate-100 rounded-2xl" />
      </div>
    )
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {storageError && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {storageError}
          </span>
          <button type="button" onClick={dismissStorageError} aria-label="Dismiss warning">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Top Trip Switcher & Actions Header */}
      <header className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeTrip?.id ?? ''}
              onChange={(e) => {
                setActiveTripId(e.target.value)
                setSelectedDayId('')
                setHighlightedActivityId(null)
              }}
              aria-label="Select active trip"
              className="text-lg sm:text-xl font-black text-slate-900 bg-transparent border-b-2 border-primary-200 focus:border-primary-600 focus:outline-none pr-6"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          {activeTrip && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 font-medium">
                <Calendar className="h-3.5 w-3.5 text-primary-600" />
                {activeTrip.startDate} → {activeTrip.endDate} ({activeTrip.days.length} days)
              </span>
              <span className="inline-flex items-center gap-1 font-medium">
                <MapPin className="h-3.5 w-3.5 text-primary-600" />
                {activeTrip.destinations.map((d) => d.city).join(' · ') || 'No destinations'}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setTripToEdit(null)
              setTripModalOpen(true)
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-600 text-white text-xs font-bold hover:bg-primary-700 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            New Trip
          </button>

          {activeTrip && (
            <>
              <button
                type="button"
                onClick={() => {
                  setTripToEdit(activeTrip)
                  setTripModalOpen(true)
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => deleteTrip(activeTrip.id)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </>
          )}
        </div>
      </header>

      {/* Workspace Tabs */}
      <nav className="flex items-center gap-2 border-b border-slate-200 pb-1 overflow-x-auto">
        {(
          [
            { id: 'PLAN', label: 'Itinerary & Map', icon: MapIcon },
            { id: 'PACKING', label: 'Packing Lists', icon: CheckSquare },
            { id: 'AI', label: 'AI Travel Assistant', icon: Sparkles },
          ] as Array<{ id: WorkspaceTab; label: string; icon: typeof MapIcon }>
        ).map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-t-xl border-b-2 transition-colors shrink-0 ${
                active
                  ? 'border-primary-600 text-primary-600 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          )
        })}
      </nav>

      {/* Empty state if all trips deleted */}
      {!activeTrip ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center space-y-3">
          <h2 className="text-lg font-bold text-slate-900">No Trips Planned Yet</h2>
          <p className="text-sm text-slate-500">
            Create your first multi-city trip to unlock the visual timeline, map optimizer, and AI assistant.
          </p>
          <button
            type="button"
            onClick={() => {
              setTripToEdit(null)
              setTripModalOpen(true)
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-bold hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" />
            Create First Trip
          </button>
        </div>
      ) : tab === 'PLAN' ? (
        /* Split-screen Desktop View: Itinerary Timeline | Interactive Map & Nearby */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-6">
            <DayTimeline
              days={activeTrip.days}
              activeDayId={activeDay?.id ?? ''}
              highlightedActivityId={highlightedActivityId}
              onSelectDay={(id) => {
                setSelectedDayId(id)
                setHighlightedActivityId(null)
              }}
              onSelectActivity={(id) => setHighlightedActivityId(id)}
              onMoveActivity={moveActivity}
              onUpsertActivity={upsertActivity}
              onDeleteActivity={deleteActivity}
            />
          </div>

          <div className="xl:col-span-6 space-y-4 xl:sticky xl:top-6">
            {activeDay && routeSummary && (
              <>
                <InteractiveTripMap
                  activities={activeDay.activities}
                  fallbackCenter={activeTrip.destinations[0]?.coordinates}
                  highlightedActivityId={highlightedActivityId}
                  onSelectPin={(id) => setHighlightedActivityId(id)}
                />

                <RouteMetricsBar
                  dayId={activeDay.id}
                  activities={activeDay.activities}
                  summary={routeSummary}
                  mode={travelMode}
                  unit={distanceUnit}
                  onChangeMode={setTravelMode}
                  onChangeUnit={setDistanceUnit}
                  onApplyOptimizedOrder={(ordered) =>
                    replaceDayWithOptimizedOrder(activeDay.id, ordered)
                  }
                />

                <NearbyDiscoveryPanel
                  center={highlightedCoords}
                  anchorLabel={anchorLabel}
                  dayNumber={activeDay.dayNumber}
                  onAddPlace={(place) => addNearbyPlaceToDay(activeDay.id, place)}
                />
              </>
            )}
          </div>
        </div>
      ) : tab === 'PACKING' ? (
        <PackingChecklist
          packingList={activeTrip.packingList}
          templates={templates}
          onAddItem={addPackingItem}
          onToggleItem={togglePackingItem}
          onRemoveItem={removePackingItem}
          onSaveTemplate={savePackingTemplate}
          onApplyTemplate={applyPackingTemplate}
          onDeleteTemplate={deletePackingTemplate}
        />
      ) : (
        <AIPlannerPanel
          defaultDestinations={activeTrip.destinations.map((d) => d.city)}
          defaultDurationDays={activeTrip.days.length}
          onApplyPlan={(plan, mode) => {
            applyAIPlanToTrip(plan, mode)
            setTab('PLAN')
          }}
          onAddSingleActivity={handleAddSingleAIActivity}
        />
      )}

      <TripFormModal
        isOpen={tripModalOpen}
        initialTrip={tripToEdit}
        onClose={() => setTripModalOpen(false)}
        onSubmit={(input) => {
          if (tripToEdit) {
            editTrip(tripToEdit.id, input)
          } else {
            const created = createTrip(input)
            setSelectedDayId(created.days[0]?.id ?? '')
          }
        }}
      />
    </main>
  )
}

export default TripPlannerPage
