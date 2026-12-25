'use client'

// ============================================================
// AIPlannerPanel — Module C: AI Travel Assistant
// ============================================================

import React, { useEffect, useRef, useState } from 'react'
import {
  Sparkles,
  Check,
  AlertCircle,
  Clock,
  DollarSign,
  Plus,
  RefreshCw,
} from 'lucide-react'
import type {
  AIPlannerResponse,
  AISuggestedActivity,
  BudgetTier,
  GroupType,
  TravelStyle,
} from '@/types/trip'
import { apiClient } from '@/lib/api/client'
import { useUserId } from '@/hooks/useUserId'
import { getUserLocal, setUserLocal } from '@/lib/offline/userLocal'

/** What survives a refresh: the generated plan and which suggestions were already added. */
interface SavedPlan {
  plan: AIPlannerResponse
  addedIds: string[]
  notice: string | null
}

interface AIPlannerPanelProps {
  defaultDestinations: string[]
  defaultDurationDays?: number
  /** When planning for an existing trip, sent so the server checks edit rights */
  tripId?: string
  /** Resolves to a user-facing summary, e.g. "Added 9 activities". */
  onApplyPlan: (plan: AIPlannerResponse, mode: 'APPEND' | 'REPLACE') => Promise<string | void> | void
  onAddSingleActivity: (dayNumber: number, activity: AISuggestedActivity) => Promise<void> | void
}

const BUDGET_TIERS: BudgetTier[] = ['BUDGET', 'MODERATE', 'LUXURY']
const TRAVEL_STYLES: TravelStyle[] = ['RELAXED', 'CULTURAL', 'ADVENTURE', 'FOODIE']
const GROUP_TYPES: GroupType[] = ['SOLO', 'COUPLE', 'FAMILY', 'FRIENDS']

export function AIPlannerPanel({
  defaultDestinations,
  defaultDurationDays = 3,
  tripId,
  onApplyPlan,
  onAddSingleActivity,
}: AIPlannerPanelProps) {
  const [destInput, setDestInput] = useState(
    defaultDestinations.length > 0 ? defaultDestinations.join(', ') : 'Tokyo, Kyoto'
  )
  const [durationDays, setDurationDays] = useState(Math.max(1, Math.min(14, defaultDurationDays)))
  const [budgetTier, setBudgetTier] = useState<BudgetTier>('MODERATE')
  const [travelStyle, setTravelStyle] = useState<TravelStyle>('CULTURAL')
  const [groupType, setGroupType] = useState<GroupType>('COUPLE')
  const [wishes, setWishes] = useState('')

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [plan, setPlan] = useState<AIPlannerResponse | null>(null)
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [isApplying, setIsApplying] = useState(false)
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set())
  const [addingId, setAddingId] = useState<string | null>(null)

  // Keep the plan across refreshes, for this user and this trip only (7 days, wiped on logout)
  const userId = useUserId()
  const storeName = `ai-plan:${tripId ?? 'new'}`
  const restoredFor = useRef<string | null>(null)
  useEffect(() => {
    const key = `${userId}:${storeName}`
    if (!userId || restoredFor.current === key) return
    let cancelled = false
    void Promise.resolve().then(() => {
      if (cancelled) return
      restoredFor.current = key
      const saved = getUserLocal<SavedPlan>(userId, storeName)
      if (saved?.plan?.days) {
        setPlan(saved.plan)
        setAddedIds(new Set(saved.addedIds ?? []))
        setNotice(saved.notice ?? null)
      }
    })
    return () => {
      cancelled = true
    }
  }, [userId, storeName])
  useEffect(() => {
    // Only write once the restore above has run, so an empty state never overwrites a saved plan
    if (!userId || !plan || restoredFor.current !== `${userId}:${storeName}`) return
    setUserLocal<SavedPlan>(userId, storeName, { plan, addedIds: Array.from(addedIds), notice })
  }, [userId, storeName, plan, addedIds, notice])

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setError(null)
    setAppliedBanner(null)
    setIsLoading(true)

    try {
      const destinations = destInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

      const { plan: generated, notice: serverNotice } = await apiClient<{
        plan: AIPlannerResponse
        notice: string | null
      }>('/api/ai/assistant', {
        method: 'POST',
        body: JSON.stringify({
          destinations,
          durationDays,
          budgetTier,
          travelStyle,
          groupType,
          notes: wishes.trim() || undefined,
          tripId: tripId || undefined,
        }),
      })
      setPlan(generated)
      setNotice(serverNotice)
      setAddedIds(new Set())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate itinerary.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleApply = async (mode: 'APPEND' | 'REPLACE') => {
    if (!plan) return
    setError(null)
    setIsApplying(true)
    try {
      const summary = await onApplyPlan(plan, mode)
      setAddedIds(new Set(plan.days.flatMap((d) => d.activities.map((a) => a.id))))
      setAppliedBanner(
        summary ||
          (mode === 'REPLACE'
            ? 'Applied AI itinerary to your active trip!'
            : 'Appended AI suggestions to your active trip!')
      )
      setTimeout(() => setAppliedBanner(null), 5000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply the plan.')
    } finally {
      setIsApplying(false)
    }
  }

  const handleAddOne = async (dayNumber: number, act: AISuggestedActivity) => {
    setError(null)
    setAddingId(act.id)
    try {
      await onAddSingleActivity(dayNumber, act)
      setAddedIds((prev) => new Set(prev).add(act.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add activity.')
    } finally {
      setAddingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Input Form */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-[#EAE5DA] bg-white p-5 sm:p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-600 to-primary-600 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#14243A]">AI Itinerary Generator</h3>
            <p className="text-xs text-[#77808C]">
              Generate structured Morning / Afternoon / Evening plans with cost estimates.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#252A31] mb-1">
              Destination(s) (comma-separated)
            </label>
            <input
              type="text"
              value={destInput}
              onChange={(e) => setDestInput(e.target.value)}
              placeholder="e.g. Tokyo, Kyoto"
              className="w-full rounded-xl border border-[#EAE5DA] px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#252A31] mb-1">
              Duration (1–14 days)
            </label>
            <input
              type="number"
              min="1"
              max="14"
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className="w-full rounded-xl border border-[#EAE5DA] px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#252A31] mb-1.5">Budget Tier</label>
            <div className="grid grid-cols-3 gap-1 bg-[#F1EDE4] p-1 rounded-xl">
              {BUDGET_TIERS.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setBudgetTier(tier)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                    budgetTier === tier ? 'bg-white text-[#263F5B] shadow-xs' : 'text-[#77808C]'
                  }`}
                >
                  {tier[0] + tier.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#252A31] mb-1.5">Travel Style</label>
            <select
              value={travelStyle}
              onChange={(e) => setTravelStyle(e.target.value as TravelStyle)}
              className="w-full rounded-xl border border-[#EAE5DA] bg-white px-3 py-2 text-sm"
            >
              {TRAVEL_STYLES.map((style) => (
                <option key={style} value={style}>
                  {style[0] + style.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#252A31] mb-1.5">Group Type</label>
            <select
              value={groupType}
              onChange={(e) => setGroupType(e.target.value as GroupType)}
              className="w-full rounded-xl border border-[#EAE5DA] bg-white px-3 py-2 text-sm"
            >
              {GROUP_TYPES.map((g) => (
                <option key={g} value={g}>
                  {g[0] + g.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#252A31] mb-1.5">
            Extra wishes (optional)
          </label>
          <input
            type="text"
            value={wishes}
            onChange={(e) => setWishes(e.target.value)}
            maxLength={1000}
            placeholder="e.g. vegetarian food, avoid long walks, one rest afternoon"
            className="w-full rounded-xl border border-[#EAE5DA] px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-primary-600 text-white text-sm font-bold shadow-md hover:opacity-95 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {isLoading ? 'Generating Plan...' : 'Generate AI Itinerary'}
          </button>
        </div>
      </form>

      {/* Error State */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => handleGenerate()}
            className="inline-flex items-center gap-1 font-bold underline"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="rounded-2xl border border-[#EAE5DA] bg-white p-5 space-y-3 animate-pulse"
            >
              <div className="h-5 w-1/3 bg-slate-200 rounded" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="h-24 bg-[#F1EDE4] rounded-xl" />
                <div className="h-24 bg-[#F1EDE4] rounded-xl" />
                <div className="h-24 bg-[#F1EDE4] rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Generated Itinerary Preview */}
      {plan && !isLoading && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-primary-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-lg font-black text-[#14243A]">{plan.title}</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-indigo-700 border border-indigo-200">
                  {plan.source === 'LIVE_AI' ? 'Live AI' : 'Smart Engine'}
                </span>
              </div>
              <p className="text-xs text-[#77808C]">{plan.summary}</p>
              <p className="text-xs font-bold text-[#4D5D4C] inline-flex items-center gap-1 pt-0.5">
                <DollarSign className="h-3.5 w-3.5" />
                Est. Total Activities Cost: ${plan.totalEstimatedCostUsd}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleApply('APPEND')}
                disabled={isApplying}
                className="disabled:opacity-50 px-3.5 py-2 rounded-xl border border-indigo-300 bg-white text-indigo-700 text-xs font-bold hover:bg-indigo-50"
              >
                Append to Trip
              </button>
              <button
                type="button"
                onClick={() => handleApply('REPLACE')}
                disabled={isApplying}
                className="disabled:opacity-50 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#14243A] text-white text-xs font-bold hover:bg-[#263F5B] shadow-sm"
              >
                <Check className="h-4 w-4" />
                {isApplying ? 'Applying...' : 'Replace Trip Days'}
              </button>
            </div>
          </div>

          {notice && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {notice}
            </div>
          )}

          {appliedBanner && (
            <div className="rounded-xl border border-emerald-200 bg-[#879786]/15 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <Check className="h-4 w-4 text-[#6D7D6C]" />
              {appliedBanner}
            </div>
          )}

          <div className="space-y-4">
            {plan.days.map((day) => (
              <div
                key={day.dayNumber}
                className="rounded-2xl border border-[#EAE5DA] bg-white p-4 sm:p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EAE5DA]">
                  <div>
                    <h5 className="text-sm font-bold text-[#14243A]">
                      Day {day.dayNumber} — {day.cityLabel}
                    </h5>
                    <p className="text-[11px] text-[#77808C]">{day.theme}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {day.activities.map((act) => (
                    <div
                      key={act.id}
                      className="rounded-xl border border-[#EAE5DA] bg-[#F8F6F1]/50 p-3 flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#263F5B]">
                          <span>{act.slot}</span>
                          <span className="text-[#4D5D4C]">
                            {act.estimatedCostUsd > 0 ? `$${act.estimatedCostUsd}` : 'Free'}
                          </span>
                        </div>
                        <h6 className="text-xs font-bold text-[#14243A]">{act.title}</h6>
                        <p className="text-[11px] text-[#77808C] leading-relaxed line-clamp-3">
                          {act.description}
                        </p>
                        <div className="flex items-center gap-1 text-[10px] text-[#77808C]">
                          <Clock className="h-3 w-3" />
                          {act.startTime} – {act.endTime}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddOne(day.dayNumber, act)}
                        disabled={addedIds.has(act.id) || addingId === act.id || isApplying}
                        className="inline-flex items-center justify-center gap-1 w-full py-1.5 rounded-lg bg-white border border-[#EAE5DA] text-[11px] font-semibold text-[#263F5B] hover:bg-[#F8F6F1] disabled:opacity-60 disabled:hover:bg-white"
                      >
                        {addedIds.has(act.id) ? (
                          <>
                            <Check className="h-3 w-3" />
                            Added to Day {day.dayNumber}
                          </>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" />
                            {addingId === act.id ? 'Adding...' : `Add to Day ${day.dayNumber}`}
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
