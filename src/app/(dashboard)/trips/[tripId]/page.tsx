'use client'

// ============================================================
// Trip Detail Hub Page
// Route: /trips/[tripId]
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useEffect, useMemo, useState, Suspense } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import useSWR, { mutate as mutateKeys } from 'swr'
import Link from 'next/link'
import {
  Calendar as CalendarIcon,
  DollarSign,
  Share2,
  MapPin,
  Clock,
  ArrowLeft,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Eye,
  SlidersHorizontal,
  CalendarDays,
  Receipt,
  Sparkles,
  Layers,
  FileText,
  StickyNote,
  Luggage,
  BookOpen,
  Pencil,
  Printer,
} from 'lucide-react'
import type { ApiResponse, Trip } from '@/types'
import { TRIP_STATUS_COLORS, TRIP_STATUS_LABELS } from '@/types'
import { ItineraryBuilder } from '@/features/itinerary/components/ItineraryBuilder'
import { ItineraryView } from '@/features/itinerary/components/ItineraryView'
import { BudgetSummary } from '@/features/budget/components/BudgetSummary'
import { BudgetBreakdown } from '@/features/budget/components/BudgetBreakdown'
import { BudgetItemForm } from '@/features/budget/components/BudgetItemForm'
import { TripCalendar } from '@/features/calendar/components/TripCalendar'
import { TimelineView } from '@/features/calendar/components/TimelineView'
import { InteractiveTripMap } from '@/features/maps/InteractiveTripMap'
import { itineraryFallbackCenter, itineraryToMapActivities } from '@/features/maps/itineraryAdapter'
import { BookingsAndDocsHub } from '@/features/bookings/BookingsAndDocsHub'
import { TripNotesPanel } from '@/features/notes/components/TripNotesPanel'
import { TripPackingChecklist } from '@/features/itinerary/TripPackingChecklist'
import { CollaborationAndJournal } from '@/features/collaboration/CollaborationAndJournal'
import { BudgetDashboard } from '@/features/budget/BudgetDashboard'
import { TripAIPlanner } from '@/features/ai-planner/TripAIPlanner'
import { TripFormModal, type TripFormInput } from '@/features/itinerary/TripFormModal'
import { apiClient } from '@/lib/api/client'
import { useBudget } from '@/hooks/useBudget'
import { useItinerary } from '@/hooks/useItinerary'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { formatDisplayDate, tripDurationDays } from '@/lib/utils/date'
import { formatAmount } from '@/lib/utils/budget'
import { TripLiveProvider, TripLiveBar } from '@/components/trips/TripLive'

const TABS = ['itinerary', 'ai', 'budget', 'calendar', 'map', 'bookings', 'packing', 'notes', 'journal', 'overview'] as const
type HubTab = (typeof TABS)[number]

function parseTab(value: string | null | undefined): HubTab {
  return TABS.includes(value as HubTab) ? (value as HubTab) : 'itinerary'
}

const fetchTrip = async (url: string) => {
  const res = await fetch(url)
  const json: ApiResponse<Trip> = await res.json()
  if (!res.ok || json.error) {
    throw new Error(json.error || 'Failed to load trip')
  }
  return json.data
}

function TripDetailContent() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const tripId = typeof params?.tripId === 'string' ? params.tripId : ''

  // Current tab mirrors the ?tab= search param (default: itinerary)
  const tabParam = searchParams?.get('tab')
  const [prevTabParam, setPrevTabParam] = useState(tabParam)
  const [activeTab, setActiveTab] = useState<HubTab>(() => parseTab(tabParam))
  if (tabParam !== prevTabParam) {
    setPrevTabParam(tabParam)
    setActiveTab(parseTab(tabParam))
  }
  const [highlightedPinId, setHighlightedPinId] = useState<string | null>(null)

  // Fetch Trip Details
  const { data: trip, error: tripError, isLoading: isTripLoading, mutate: mutateTrip } = useSWR(
    tripId ? `/api/trips/${tripId}` : null,
    fetchTrip
  )

  // Budget Hook for Budget tab
  const {
    summary: budgetSummary,
    isLoading: isBudgetLoading,
    addBudgetItem,
    togglePaidStatus,
    mutate: mutateBudget,
  } = useBudget(tripId)

  // Itinerary Hook for Calendar / Overview
  const { days, isLoading: isItineraryLoading, updateItem } = useItinerary(tripId)
  const mapActivities = useMemo(() => itineraryToMapActivities(days), [days])
  const mapFallbackCenter = useMemo(() => itineraryFallbackCenter(days), [days])

  // Add Standalone Budget Expense modal
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false)

  // Edit-details modal (owners and editors)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const handleSaveTrip = async (input: TripFormInput) => {
    await apiClient(`/api/trips/${tripId}`, { method: 'PATCH', body: JSON.stringify(input) })
    await mutateTrip()
    // Dates can add or remove itinerary days, so refresh everything for this trip
    await mutateKeys((key) => typeof key === 'string' && key.startsWith(`/api/trips/${tripId}`))
  }

  // Share Modal state
  const [isShareModalOpen, setIsShareModalOpen] = useState(false)
  const [shareToken, setShareToken] = useState<string | null>(null)
  const [isGeneratingShare, setIsGeneratingShare] = useState(false)
  const [isCopied, setIsCopied] = useState(false)
  const [shareError, setShareError] = useState<string | null>(null)

  // Selected day in calendar to scroll in timeline
  const [calendarSelectedDay, setCalendarSelectedDay] = useState<number | null>(null)

  // Generate or open share link
  const handleOpenShare = async () => {
    setIsShareModalOpen(true)
    setShareError(null)
    setIsGeneratingShare(true)
    try {
      const res = await fetch(`/api/trips/${tripId}/share`, { method: 'POST' })
      const json = await res.json()
      if (json.data?.shareToken) {
        setShareToken(json.data.shareToken)
      } else {
        setShareError(json.error || 'Failed to generate share link')
      }
    } catch {
      setShareError('Error communicating with share service')
    } finally {
      setIsGeneratingShare(false)
    }
  }

  // Copy share URL
  const handleCopyShareUrl = () => {
    if (!shareToken) return
    const url = `${window.location.origin}/share/${shareToken}`
    navigator.clipboard.writeText(url)
    setIsCopied(true)
    setTimeout(() => setIsCopied(false), 2500)
  }

  // Revoke share URL
  const handleRevokeShare = async () => {
    try {
      await fetch(`/api/trips/${tripId}/share`, { method: 'DELETE' })
      setShareToken(null)
      setIsShareModalOpen(false)
    } catch {
      // Fallback
    }
  }

  // Handle tab change
  const handleTabChange = (tab: HubTab) => {
    setActiveTab(tab)
    router.replace(`/trips/${tripId}?tab=${tab}`, { scroll: false })
  }

  if (isTripLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Spinner size="lg" label="Loading trip adventure..." />
      </div>
    )
  }

  if (tripError || !trip) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <ErrorState
          title="Trip Not Found"
          description={tripError ? tripError.message : 'The requested trip does not exist or you do not have permission to view it.'}
          retry={() => mutateTrip()}
        />
        <div className="text-center mt-4">
          <Link href="/trips">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Return to My Trips
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  // What this user may do on this trip (the API enforces it; the UI just hides what won't work)
  const myRole = trip.myRole ?? 'OWNER'
  const isOwner = myRole === 'OWNER'
  const canEdit = myRole !== 'VIEWER'

  const durationDays = tripDurationDays(trip.startDate, trip.endDate)
  const statusColor = TRIP_STATUS_COLORS[trip.status] || 'bg-[#F1EDE4] text-[#252A31]'
  const statusLabel = TRIP_STATUS_LABELS[trip.status] || trip.status

  return (
    <TripLiveProvider tripId={tripId}>
    <div className="min-h-screen pb-20">
      {/* Top Breadcrumb & Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex items-center justify-between gap-4 pb-4">
          <Link
            href="/trips"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#77808C] hover:text-[#14243A] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>My Trips</span>
          </Link>

          <div className="flex items-center gap-2">
            <TripLiveBar />
            {!isOwner && (
              <span className="rounded-full bg-[#F1EDE4] px-3 py-1 text-xs font-semibold text-[#14243A]">
                {myRole === 'EDITOR' ? 'Editor' : 'View only'}
              </span>
            )}
            <Link
              href={`/trips/${tripId}/print`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#EAE5DA] bg-white px-3 text-xs font-semibold text-[#14243A] hover:bg-[#F8F6F1]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / PDF</span>
            </Link>
            {canEdit && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsEditOpen(true)}
                className="h-8 text-xs font-semibold px-3"
              >
                <Pencil className="h-3.5 w-3.5 text-[#14243A]" />
                <span>Edit Details</span>
              </Button>
            )}
            {isOwner && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleOpenShare}
                className="h-8 text-xs font-semibold px-3"
              >
                <Share2 className="h-3.5 w-3.5 text-[#14243A]" />
                <span>Share Trip</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Hero Header Card */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 via-primary-950 to-slate-900 text-white p-6 sm:p-8 lg:p-10 shadow-xl">
          {/* Subtle background glow */}
          <div className="absolute -right-20 -bottom-20 w-80 h-80 rounded-full bg-[#C6A66B]/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              {/* Status pill & Currency */}
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${statusColor}`}>
                  {statusLabel}
                </span>

                <span className="bg-white/10 backdrop-blur-md text-white/90 text-xs font-semibold px-3 py-1 rounded-full border border-white/10">
                  {durationDays} Days Itinerary
                </span>

                {trip.totalBudget && (
                  <span className="bg-[#879786]/20 backdrop-blur-md text-emerald-300 text-xs font-semibold px-3 py-1 rounded-full border border-emerald-500/30 flex items-center gap-1">
                    <DollarSign className="h-3 w-3" />
                    Budget: {formatAmount(trip.totalBudget, trip.currency)}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
                {trip.title}
              </h1>

              {trip.description && (
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed line-clamp-2">
                  {trip.description}
                </p>
              )}

              {/* Dates & Highlights */}
              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-300 pt-1 font-medium">
                <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
                  <CalendarIcon className="h-4 w-4 text-primary-400" />
                  <span>
                    {formatDisplayDate(trip.startDate)} – {formatDisplayDate(trip.endDate)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
                  <Clock className="h-4 w-4 text-amber-400" />
                  <span>{days.length} Days Planned</span>
                </div>
              </div>
            </div>

            {/* Quick Actions on Banner */}
            {isOwner && (
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  onClick={handleOpenShare}
                  className="bg-white text-[#14243A] hover:bg-[#F1EDE4] font-bold text-xs sm:text-sm shadow-md"
                >
                  <Share2 className="h-4 w-4 text-[#14243A]" />
                  Share Itinerary
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex items-center gap-2 overflow-x-auto border-b border-[#EAE5DA] pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => handleTabChange('itinerary')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'itinerary'
                  ? 'border-[#14243A] text-[#14243A] bg-white shadow-xs'
                  : 'border-transparent text-[#77808C] hover:text-[#14243A] hover:bg-[#F1EDE4]/60'
              }
            `}
          >
            <Layers className="h-4 w-4" />
            <span>Itinerary Builder</span>
            <span className="text-xs bg-[#F8F6F1] text-[#263F5B] px-2 py-0.5 rounded-full font-bold">
              {days.length}
            </span>
          </button>

          {canEdit && (
          <button
            type="button"
            onClick={() => handleTabChange('ai')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'ai'
                  ? 'border-[#14243A] text-[#14243A] bg-white shadow-xs'
                  : 'border-transparent text-[#77808C] hover:text-[#14243A] hover:bg-[#F1EDE4]/60'
              }
            `}
          >
            <Sparkles className="h-4 w-4" />
            <span>AI Planner</span>
          </button>
          )}

          <button
            type="button"
            onClick={() => handleTabChange('budget')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'budget'
                  ? 'border-[#14243A] text-[#14243A] bg-white shadow-xs'
                  : 'border-transparent text-[#77808C] hover:text-[#14243A] hover:bg-[#F1EDE4]/60'
              }
            `}
          >
            <Receipt className="h-4 w-4" />
            <span>Budget & Expenses</span>
            {budgetSummary && (
              <span className="text-xs bg-[#879786]/15 text-[#4D5D4C] px-2 py-0.5 rounded-full font-bold">
                {formatAmount(budgetSummary.totalEstimated, trip.currency)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('calendar')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'calendar'
                  ? 'border-[#14243A] text-[#14243A] bg-white shadow-xs'
                  : 'border-transparent text-[#77808C] hover:text-[#14243A] hover:bg-[#F1EDE4]/60'
              }
            `}
          >
            <CalendarDays className="h-4 w-4" />
            <span>Calendar & Timeline</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('map')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'map'
                  ? 'border-[#14243A] text-[#14243A] bg-white shadow-xs'
                  : 'border-transparent text-[#77808C] hover:text-[#14243A] hover:bg-[#F1EDE4]/60'
              }
            `}
          >
            <MapPin className="h-4 w-4" />
            <span>Map</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('bookings')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'bookings'
                  ? 'border-[#14243A] text-[#14243A] bg-white shadow-xs'
                  : 'border-transparent text-[#77808C] hover:text-[#14243A] hover:bg-[#F1EDE4]/60'
              }
            `}
          >
            <FileText className="h-4 w-4" />
            <span>Bookings</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('packing')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'packing'
                  ? 'border-[#14243A] text-[#14243A] bg-white shadow-xs'
                  : 'border-transparent text-[#77808C] hover:text-[#14243A] hover:bg-[#F1EDE4]/60'
              }
            `}
          >
            <Luggage className="h-4 w-4" />
            <span>Packing</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('notes')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'notes'
                  ? 'border-[#14243A] text-[#14243A] bg-white shadow-xs'
                  : 'border-transparent text-[#77808C] hover:text-[#14243A] hover:bg-[#F1EDE4]/60'
              }
            `}
          >
            <StickyNote className="h-4 w-4" />
            <span>Notes</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('journal')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'journal'
                  ? 'border-[#14243A] text-[#14243A] bg-white shadow-xs'
                  : 'border-transparent text-[#77808C] hover:text-[#14243A] hover:bg-[#F1EDE4]/60'
              }
            `}
          >
            <BookOpen className="h-4 w-4" />
            <span>Group & Journal</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('overview')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'overview'
                  ? 'border-[#14243A] text-[#14243A] bg-white shadow-xs'
                  : 'border-transparent text-[#77808C] hover:text-[#14243A] hover:bg-[#F1EDE4]/60'
              }
            `}
          >
            <Eye className="h-4 w-4" />
            <span>View Mode</span>
          </button>
        </div>
      </div>

      {/* Main Tab Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* TAB 1: Itinerary Builder */}
        {activeTab === 'itinerary' && (
          <ItineraryBuilder tripId={trip.id} currency={trip.currency} readOnly={!canEdit} />
        )}

        {/* TAB 2: Budget Visualization */}
        {activeTab === 'budget' && (
          <div className="space-y-6">
            <BudgetSummary summary={budgetSummary} currency={trip.currency} daysCount={days.length} />
            {budgetSummary && (
              <BudgetBreakdown
                summary={budgetSummary}
                currency={trip.currency}
                onOpenAddExpenseModal={() => setIsAddExpenseModalOpen(true)}
                onTogglePaidStatus={togglePaidStatus}
                readOnly={!canEdit}
              />
            )}
            <BudgetDashboard tripId={trip.id} readOnly={!canEdit} />
          </div>
        )}

        {/* TAB: AI Planner */}
        {activeTab === 'ai' && canEdit && <TripAIPlanner tripId={trip.id} currency={trip.currency} />}

        {/* TAB 3: Calendar & Timeline */}
        {activeTab === 'calendar' && (
          <div className="space-y-8">
            <TripCalendar
              days={days}
              startDate={trip.startDate}
              endDate={trip.endDate}
              currency={trip.currency}
              onSelectDay={(dayNum) => {
                setCalendarSelectedDay(dayNum)
                const el = document.getElementById(`timeline-day-${dayNum}`)
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }}
            />
            <div>
              <h3 className="text-base font-bold text-[#14243A] mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-[#14243A]" />
                <span>Chronological Timeline</span>
              </h3>
              <TimelineView
                days={days}
                currency={trip.currency}
                selectedDayNumber={calendarSelectedDay}
              />
            </div>
          </div>
        )}

        {/* TAB: Live Trip Map */}
        {activeTab === 'map' && (
          <div className="rounded-xl border border-[#EAE5DA] bg-white p-3 shadow-luxury">
            <InteractiveTripMap
              activities={mapActivities}
              fallbackCenter={mapFallbackCenter}
              highlightedActivityId={highlightedPinId}
              onSelectPin={setHighlightedPinId}
              onSetLocation={
                canEdit
                  ? async (activity, { lat, lng }) => {
                      await updateItem(activity.dayId, activity.id, { latitude: lat, longitude: lng })
                    }
                  : undefined
              }
            />
          </div>
        )}

        {/* TAB: Bookings */}
        {activeTab === 'bookings' && <BookingsAndDocsHub trip={trip} readOnly={!canEdit} />}

        {/* TAB: Packing */}
        {activeTab === 'packing' && <TripPackingChecklist tripId={trip.id} readOnly={!canEdit} />}

        {/* TAB: Notes */}
        {activeTab === 'notes' && <TripNotesPanel tripId={trip.id} />}

        {/* TAB: Group members & journal */}
        {activeTab === 'journal' && (
          <CollaborationAndJournal
            tripId={trip.id}
            daysCount={days.length}
            role={myRole}
            onLeft={() => router.push('/trips')}
          />
        )}

        {/* TAB 4: Read-Only Overview */}
        {activeTab === 'overview' && (
          <ItineraryView days={days} tripTitle={trip.title} readOnly />
        )}
      </div>

      {canEdit && (
        <TripFormModal
          isOpen={isEditOpen}
          trip={trip}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleSaveTrip}
        />
      )}

      {/* Add Standalone Expense Modal */}
      <BudgetItemForm
        isOpen={isAddExpenseModalOpen}
        onClose={() => setIsAddExpenseModalOpen(false)}
        currency={trip.currency}
        onSave={async (itemData) => {
          await addBudgetItem(itemData)
        }}
      />

      {/* Share Trip Modal */}
      <Modal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        title="Share Your Trip Itinerary"
        description="Anyone with this link can view your itinerary without logging in. Your private notes and budget are protected."
        size="lg"
      >
        <div className="space-y-5">
          {shareError && (
            <div className="p-3 text-xs bg-red-50 text-red-700 rounded-lg border border-red-200">
              {shareError}
            </div>
          )}

          {isGeneratingShare ? (
            <div className="py-8 text-center">
              <Spinner size="md" label="Generating secure public link..." />
            </div>
          ) : shareToken ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#F8F6F1] p-3.5 border border-[#EAE5DA]/90 space-y-2">
                <span className="text-xs font-semibold text-[#77808C] block">Public Link</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/share/${shareToken}`}
                    className="w-full text-xs font-mono bg-white px-3 py-2 rounded-lg border border-[#EAE5DA] text-[#252A31] focus:outline-none"
                  />
                  <Button
                    size="sm"
                    onClick={handleCopyShareUrl}
                    className="shrink-0 h-9 font-semibold text-xs px-3.5"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Preview Button */}
              <div className="flex items-center justify-between pt-2">
                <Link
                  href={`/share/${shareToken}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14243A] hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Preview Public Page in New Tab</span>
                </Link>

                <button
                  type="button"
                  onClick={handleRevokeShare}
                  className="text-xs text-red-600 hover:text-red-700 font-medium"
                >
                  Revoke Link
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <Button onClick={handleOpenShare} isLoading={isGeneratingShare}>
                Generate Public Share Link
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </div>
    </TripLiveProvider>
  )
}

export default function TripDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <Spinner size="lg" label="Loading trip adventure..." />
        </div>
      }
    >
      <TripDetailContent />
    </Suspense>
  )
}
