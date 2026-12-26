'use client'

// ============================================================
// Budget Dedicated Subpage
// Route: /trips/[tripId]/budget
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState } from 'react'
import { useParams } from 'next/navigation'
import useSWR from 'swr'
import Link from 'next/link'
import { ArrowLeft, Receipt, Plus } from 'lucide-react'
import type { ApiResponse, Trip } from '@/types'
import { BudgetSummary } from '@/features/budget/components/BudgetSummary'
import { BudgetBreakdown } from '@/features/budget/components/BudgetBreakdown'
import { BudgetItemForm } from '@/features/budget/components/BudgetItemForm'
import { CostEstimatorPanel } from '@/features/budget/components/CostEstimatorPanel'
import { BudgetDashboard } from '@/features/budget/BudgetDashboard'
import { TripHubNav } from '@/features/trips/components/TripHubNav'
import { useBudget } from '@/hooks/useBudget'
import { useItinerary } from '@/hooks/useItinerary'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { TripLiveProvider, TripLiveBar } from '@/components/trips/TripLive'

const fetchTrip = async (url: string) => {
  const res = await fetch(url)
  const json: ApiResponse<Trip> = await res.json()
  if (!res.ok || json.error) {
    throw new Error(json.error || 'Failed to load trip')
  }
  return json.data
}

export default function TripBudgetPage() {
  const params = useParams()
  const tripId = typeof params?.tripId === 'string' ? params.tripId : ''

  const { data: trip, error, isLoading, mutate: mutateTrip } = useSWR(
    tripId ? `/api/trips/${tripId}` : null,
    fetchTrip
  )

  const {
    summary,
    isLoading: isBudgetLoading,
    addBudgetItem,
    togglePaidStatus,
    mutate: mutateBudget,
  } = useBudget(tripId)

  const { days } = useItinerary(tripId)

  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false)

  if (isLoading || isBudgetLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Spinner size="lg" label="Loading budget breakdown..." />
      </div>
    )
  }

  if (error || !trip) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <ErrorState
          title="Trip Not Found"
          description={error ? error.message : 'Could not load budget data.'}
          retry={() => mutateTrip()}
        />
      </div>
    )
  }

  const canEdit = trip.myRole !== 'VIEWER'

  return (
    <TripLiveProvider tripId={tripId}>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href={`/trips/${tripId}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-[#14243A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Trip Overview</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-100 text-sage-ink flex items-center justify-center font-bold shrink-0">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-[#14243A]">{trip.title} — Budget & Expenses</h1>
            <p className="text-sm text-muted mt-0.5">
              Visualize expense breakdowns, track paid amounts, and manage trip finances.
            </p>
          </div>
        </div>

        {canEdit && (
          <Button
            size="sm"
            onClick={() => setIsAddExpenseModalOpen(true)}
            className="font-semibold text-xs self-start sm:self-center"
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        )}
      </div>

      {/* Unified Trip Hub Tabs */}
      <TripHubNav tripId={trip.id} activeTab="budget" role={trip.myRole} />

      <BudgetSummary summary={summary} currency={trip.currency} daysCount={days.length} />

      {summary && (
        <BudgetBreakdown
          summary={summary}
          currency={trip.currency}
          onOpenAddExpenseModal={() => setIsAddExpenseModalOpen(true)}
          onTogglePaidStatus={togglePaidStatus}
          readOnly={!canEdit}
        />
      )}

      <CostEstimatorPanel
        currency={trip.currency}
        daysCount={days.length}
        defaultCity={days.find((d) => d.city)?.city?.name ?? ''}
      />

      <BudgetDashboard tripId={trip.id} readOnly={!canEdit} />

      <BudgetItemForm
        isOpen={isAddExpenseModalOpen}
        onClose={() => setIsAddExpenseModalOpen(false)}
        currency={trip.currency}
        onSave={async (itemData) => {
          await addBudgetItem(itemData)
        }}
      />
    </div>
    </TripLiveProvider>
  )
}
