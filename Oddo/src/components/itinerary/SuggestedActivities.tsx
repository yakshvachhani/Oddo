'use client'

// ============================================================
// Feature 6: SuggestedActivities Component
// Displays rule-based seeded Activity suggestions for a day
// that fit remaining trip budget and improve category diversity.
// ============================================================

import React, { useState } from 'react'
import { Sparkles, Plus, Star, Clock, Wallet, RefreshCw, AlertCircle } from 'lucide-react'
import type { ActivityCategory, CreateItineraryItemRequest } from '@/types'
import { ACTIVITY_CATEGORY_LABELS } from '@/types'
import type { SuggestedActivity } from '@/types/suggestions'
import { useSuggestions } from '@/hooks/useSuggestions'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { formatAmount } from '@/lib/utils/budget'

interface SuggestedActivitiesProps {
  tripId: string
  dayId: string
  cityName: string
  currency?: string
  isDayEmpty: boolean
  onQuickAdd: (payload: CreateItineraryItemRequest) => Promise<void>
}

const QUICK_CATEGORIES: Array<ActivityCategory | 'ALL'> = [
  'ALL',
  'SIGHTSEEING',
  'FOOD',
  'CULTURE',
  'ADVENTURE',
  'SHOPPING',
  'WELLNESS',
]

export function SuggestedActivities({
  tripId,
  dayId,
  cityName,
  currency = 'USD',
  isDayEmpty,
  onQuickAdd,
}: SuggestedActivitiesProps) {
  const [isOpen, setIsOpen] = useState(isDayEmpty)
  const [categoryFilter, setCategoryFilter] = useState<ActivityCategory | 'ALL'>('ALL')
  const [includeOverBudget, setIncludeOverBudget] = useState(false)
  const [addingId, setAddingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const {
    suggestions,
    remainingBudget,
    totalBudget,
    isLoading,
    isError,
    mutate,
  } = useSuggestions(
    tripId,
    dayId,
    {
      category: categoryFilter === 'ALL' ? undefined : categoryFilter,
      limit: 6,
      includeOverBudget,
    },
    isOpen
  )

  const handleAdd = async (activity: SuggestedActivity) => {
    setAddingId(activity.id)
    setActionError(null)
    try {
      await onQuickAdd({
        activityId: activity.id,
        title: activity.name,
        description: activity.description ?? undefined,
        category: activity.category,
        durationMinutes: activity.durationMinutes ?? undefined,
        estimatedCost: activity.estimatedCost ? parseFloat(activity.estimatedCost) : undefined,
        currency: activity.currency || currency,
      })
      await mutate()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add activity.')
    } finally {
      setAddingId(null)
    }
  }

  return (
    <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/60 via-white to-primary-50/40 overflow-hidden">
      {/* Header / Toggle */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-indigo-50/60 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-7 w-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">
              Smart Suggestions for {cityName}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {isDayEmpty
                ? 'Fill this empty day with activities that fit your budget'
                : 'Discover more budget-friendly activities in this city'}
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold text-indigo-600 shrink-0">
          {isOpen ? 'Hide' : 'Show Ideas'}
        </span>
      </button>

      {isOpen && (
        <div className="px-4 pb-4 pt-1 space-y-3 border-t border-indigo-100/80">
          {/* Remaining budget indicator & refresh */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 flex-wrap">
              {totalBudget !== null && remainingBudget !== null ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 font-semibold">
                  <Wallet className="h-3 w-3" />
                  Remaining: {formatAmount(remainingBudget, currency)}
                </span>
              ) : (
                <span className="text-slate-500">
                  No trip budget limit set — showing top-rated picks
                </span>
              )}

              {totalBudget !== null && (
                <label className="inline-flex items-center gap-1 text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeOverBudget}
                    onChange={(e) => setIncludeOverBudget(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Include over budget
                </label>
              )}
            </div>

            <button
              type="button"
              onClick={() => mutate()}
              className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
              title="Refresh suggestions"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </button>
          </div>

          {/* Category filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {QUICK_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat === 'ALL' ? 'All' : ACTIVITY_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          {actionError && (
            <div className="flex items-center gap-1.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Suggestions Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-24 rounded-xl bg-slate-100/80 animate-pulse border border-slate-200/60"
                />
              ))}
            </div>
          ) : isError ? (
            <p className="text-xs text-slate-500 py-2">
              Could not load suggestions right now. Try refreshing.
            </p>
          ) : suggestions.length === 0 ? (
            <div className="text-xs text-slate-500 py-3 text-center bg-white/80 rounded-lg border border-dashed border-slate-200">
              No matching suggestions left for {cityName}.
              {!includeOverBudget && totalBudget !== null && (
                <span> Try checking &quot;Include over budget&quot; or changing category.</span>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {suggestions.map((act) => {
                const numericCost = act.estimatedCost ? parseFloat(act.estimatedCost) : 0
                return (
                  <div
                    key={act.id}
                    className={`rounded-xl bg-white border p-3 flex flex-col justify-between gap-2.5 shadow-xs transition-all hover:shadow-sm ${
                      act.fitsBudget ? 'border-slate-200' : 'border-amber-200 bg-amber-50/20'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h5 className="text-xs font-bold text-slate-900 truncate">{act.name}</h5>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <Badge activityCategory={act.category} className="text-[10px] px-1.5 py-0">
                              {act.category}
                            </Badge>
                            {act.rating && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-700">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                                {parseFloat(act.rating).toFixed(1)}
                              </span>
                            )}
                            {act.durationMinutes && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-500">
                                <Clock className="h-2.5 w-2.5" />
                                {act.durationMinutes}m
                              </span>
                            )}
                          </div>
                        </div>

                        <span
                          className={`text-xs font-bold shrink-0 ${
                            numericCost === 0
                              ? 'text-emerald-600'
                              : act.fitsBudget
                              ? 'text-slate-800'
                              : 'text-amber-700'
                          }`}
                        >
                          {numericCost === 0 ? 'Free' : formatAmount(numericCost, act.currency || currency)}
                        </span>
                      </div>

                      {act.reasons.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {act.reasons.map((reason) => (
                            <span
                              key={reason}
                              className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700"
                            >
                              {reason}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant={act.fitsBudget ? 'primary' : 'secondary'}
                        isLoading={addingId === act.id}
                        onClick={() => handleAdd(act)}
                        className="h-7 text-[11px] font-semibold px-2.5"
                      >
                        <Plus className="h-3 w-3" />
                        Add to Day
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
