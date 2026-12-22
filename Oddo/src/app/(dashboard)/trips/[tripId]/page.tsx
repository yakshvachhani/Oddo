'use client'

// ============================================================
// Trip Detail Hub Page
// Route: /trips/[tripId]
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState, Suspense } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import useSWR from 'swr'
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
  Layers,
  Printer,
  AlertTriangle,
  Ban,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react'
import type { ApiResponse, Trip, TripStatus } from '@/types'
import { TRIP_STATUS_COLORS, TRIP_STATUS_LABELS } from '@/types'
import { ItineraryBuilder } from '@/components/itinerary/ItineraryBuilder'
import { ItineraryView } from '@/components/itinerary/ItineraryView'
import { PrintableItinerary } from '@/components/itinerary/PrintableItinerary'
import { BudgetSummary } from '@/components/budget/BudgetSummary'
import { BudgetBreakdown } from '@/components/budget/BudgetBreakdown'
import { BudgetItemForm } from '@/components/budget/BudgetItemForm'
import { TripCalendar } from '@/components/calendar/TripCalendar'
import { TimelineView } from '@/components/calendar/TimelineView'
import { useBudget } from '@/hooks/useBudget'
import { useItinerary } from '@/hooks/useItinerary'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { formatDisplayDate, tripDurationDays } from '@/lib/utils/date'
import { formatAmount, isBudgetOverspent } from '@/lib/utils/budget'
import { printTripItinerary } from '@/lib/utils/print'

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

  // Current tab from URL searchParam or state (default: itinerary)
  const initialTab = searchParams.get('tab') || 'itinerary'
  const [activeTab, setActiveTab] = useState<'itinerary' | 'budget' | 'calendar' | 'overview'>(
    (initialTab as 'itinerary' | 'budget' | 'calendar' | 'overview') || 'itinerary'
  )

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
    togglingItemId,
    actionError: budgetActionError,
    mutate: mutateBudget,
  } = useBudget(tripId)

  // Manual Trip Status update (e.g. Draft -> Planned, Cancel, Restore)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)

  const handleStatusChange = async (nextStatus: TripStatus) => {
    if (!tripId) return
    setIsUpdatingStatus(true)
    setStatusError(null)
    try {
      const res = await fetch(`/api/trips/${tripId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      const json: ApiResponse<Trip> = await res.json()
      if (!res.ok || json.error || !json.data) {
        throw new Error(json.error || 'Failed to update trip status')
      }
      await mutateTrip(json.data, false)
    } catch (err: unknown) {
      setStatusError(err instanceof Error ? err.message : 'Failed to update trip status')
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  // Itinerary Hook for Calendar / Overview
  const { days, isLoading: isItineraryLoading } = useItinerary(tripId)

  // Add Standalone Budget Expense modal
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false)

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
  const handleTabChange = (tab: 'itinerary' | 'budget' | 'calendar' | 'overview') => {
    setActiveTab(tab)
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

  const durationDays = tripDurationDays(trip.startDate, trip.endDate)
  const statusColor = TRIP_STATUS_COLORS[trip.status] || 'bg-slate-100 text-slate-700'
  const statusLabel = TRIP_STATUS_LABELS[trip.status] || trip.status
  const isOverBudget = budgetSummary ? isBudgetOverspent(budgetSummary.remaining) : false

  return (
    <>
      <PrintableItinerary
        trip={trip}
        days={days}
        budgetSummary={budgetSummary}
        includePrivateNotes
      />

      <div className="min-h-screen pb-20 print:hidden">
      {/* Top Breadcrumb & Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
          <Link
            href="/trips"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>My Trips</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {trip.status === 'DRAFT' && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleStatusChange('PLANNED')}
                isLoading={isUpdatingStatus}
                className="h-8 text-xs font-semibold px-3 text-blue-700 border-blue-200 hover:bg-blue-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Mark Planned</span>
              </Button>
            )}
            {trip.status === 'CANCELLED' ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleStatusChange('PLANNED')}
                isLoading={isUpdatingStatus}
                className="h-8 text-xs font-semibold px-3 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Trip</span>
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleStatusChange('CANCELLED')}
                isLoading={isUpdatingStatus}
                className="h-8 text-xs font-semibold px-3 text-red-600 border-red-200 hover:bg-red-50"
              >
                <Ban className="h-3.5 w-3.5" />
                <span>Cancel Trip</span>
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => printTripItinerary(trip.title)}
              className="h-8 text-xs font-semibold px-3"
            >
              <Printer className="h-3.5 w-3.5 text-slate-600" />
              <span>Export PDF / Print</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleOpenShare}
              className="h-8 text-xs font-semibold px-3"
            >
              <Share2 className="h-3.5 w-3.5 text-primary-600" />
              <span>Share Trip</span>
            </Button>
          </div>
        </div>
        {statusError && (
          <div role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
            {statusError}
          </div>
        )}
      </div>

      {/* Hero Header Card */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 via-primary-950 to-slate-900 text-white p-6 sm:p-8 lg:p-10 shadow-xl">
          {/* Subtle background glow */}
          <div className="absolute -right-20 -bottom-20 w-80 h-80 rounded-full bg-primary-500/20 blur-3xl pointer-events-none" />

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
                  <span className="bg-emerald-500/20 backdrop-blur-md text-emerald-300 text-xs font-semibold px-3 py-1 rounded-full border border-emerald-500/30 flex items-center gap-1">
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
            <div className="flex items-center gap-2 shrink-0">
              <Button
                onClick={handleOpenShare}
                className="bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs sm:text-sm shadow-md"
              >
                <Share2 className="h-4 w-4 text-primary-600" />
                Share Itinerary
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => handleTabChange('itinerary')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'itinerary'
                  ? 'border-primary-600 text-primary-600 bg-white shadow-xs'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }
            `}
          >
            <Layers className="h-4 w-4" />
            <span>Itinerary Builder</span>
            <span className="text-xs bg-primary-50 text-primary-700 px-2 py-0.5 rounded-full font-bold">
              {days.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('budget')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'budget'
                  ? 'border-primary-600 text-primary-600 bg-white shadow-xs'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }
            `}
          >
            <Receipt className="h-4 w-4" />
            <span>Budget & Expenses</span>
            {budgetSummary && (
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                  isOverBudget
                    ? 'bg-red-100 text-red-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {isOverBudget && <AlertTriangle className="h-3 w-3" />}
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
                  ? 'border-primary-600 text-primary-600 bg-white shadow-xs'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }
            `}
          >
            <CalendarDays className="h-4 w-4" />
            <span>Calendar & Timeline</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('overview')}
            className={`
              flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all border-b-2
              ${
                activeTab === 'overview'
                  ? 'border-primary-600 text-primary-600 bg-white shadow-xs'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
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
          <ItineraryBuilder tripId={trip.id} currency={trip.currency} />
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
                togglingItemId={togglingItemId}
                actionError={budgetActionError}
              />
            )}
          </div>
        )}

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
              <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary-600" />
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

        {/* TAB 4: Read-Only Overview */}
        {activeTab === 'overview' && (
          <ItineraryView days={days} tripTitle={trip.title} readOnly />
        )}
      </div>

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
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/90 space-y-2">
                <span className="text-xs font-semibold text-slate-600 block">Public Link</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/share/${shareToken}`}
                    className="w-full text-xs font-mono bg-white px-3 py-2 rounded-lg border border-slate-300 text-slate-800 focus:outline-none"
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
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:underline"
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
    </>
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
