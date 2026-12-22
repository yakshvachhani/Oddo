// ============================================================
// Feature 6: Smart Activity Suggestions (Rule-Based Engine)
// Pure, deterministic helper — easy to unit test.
// ============================================================

import type { Activity, ActivityCategory } from '@/types'
import type { SuggestedActivity } from '@/types/suggestions'

export type SuggestActivitiesInput = {
  candidates: Activity[]
  /** Activity IDs already scheduled anywhere on the trip */
  scheduledActivityIds: Set<string>
  /** Category counts already scheduled on the target day */
  dayCategoryCounts: Partial<Record<ActivityCategory, number>>
  /** Category counts already scheduled across the whole trip */
  tripCategoryCounts: Partial<Record<ActivityCategory, number>>
  /** Remaining trip budget in numeric form, or null if no totalBudget set */
  remainingBudget: number | null
  /** Optional explicit category filter */
  categoryFilter?: ActivityCategory
  /** Include activities that exceed remainingBudget (flagged fitsBudget: false) */
  includeOverBudget?: boolean
  /** Max suggestions to return */
  limit?: number
}

/**
 * Computes rule-based activity suggestions for an itinerary day slot.
 *
 * Scoring factors (deterministic, no external AI required):
 *  - Fits remaining budget (or free): strong boost
 *  - Rating (0-5): scaled contribution
 *  - Category diversity on the day: boosts underrepresented categories
 *  - Category balance across the trip: mild boost for new categories
 *  - Free activities when budget is tight (< $50 remaining): bonus
 *  - Reasonable duration (<= 240 min) for filling empty day slots
 */
export function computeActivitySuggestions(input: SuggestActivitiesInput): {
  suggestions: SuggestedActivity[]
  totalCandidates: number
} {
  const {
    candidates,
    scheduledActivityIds,
    dayCategoryCounts,
    tripCategoryCounts,
    remainingBudget,
    categoryFilter,
    includeOverBudget = false,
    limit = 6,
  } = input

  const unscheduled = candidates.filter((act) => {
    if (scheduledActivityIds.has(act.id)) return false
    if (categoryFilter && act.category !== categoryFilter) return false
    return true
  })

  const scored: SuggestedActivity[] = []

  for (const act of unscheduled) {
    const cost = act.estimatedCost ? parseFloat(act.estimatedCost) : 0
    const numericCost = Number.isFinite(cost) ? Math.max(0, cost) : 0
    const fitsBudget =
      remainingBudget === null || numericCost <= Math.max(0, remainingBudget)

    if (!fitsBudget && !includeOverBudget) {
      continue
    }

    let score = 0
    const reasons: string[] = []

    // 1. Rating contribution (up to 50 pts)
    const rating = act.rating ? parseFloat(act.rating) : 0
    if (Number.isFinite(rating) && rating > 0) {
      score += rating * 10
      if (rating >= 4.7) {
        reasons.push(`Top rated (${rating.toFixed(1)})`)
      }
    }

    // 2. Budget fit contribution
    if (numericCost === 0) {
      score += 22
      reasons.push('Free activity')
    } else if (remainingBudget === null) {
      score += 10
    } else if (fitsBudget) {
      const ratio = remainingBudget > 0 ? numericCost / remainingBudget : 0
      // Prefer activities that comfortably fit without draining the whole budget
      if (ratio <= 0.25) {
        score += 20
        reasons.push('Budget-friendly')
      } else if (ratio <= 0.5) {
        score += 14
        reasons.push('Fits remaining budget')
      } else {
        score += 8
        reasons.push('Within remaining budget')
      }
    } else {
      score -= 30
      reasons.push('Over remaining budget')
    }

    // 3. Category diversity on the target day
    const dayCount = dayCategoryCounts[act.category] ?? 0
    if (dayCount === 0) {
      score += 15
      const tripCount = tripCategoryCounts[act.category] ?? 0
      if (tripCount === 0) {
        score += 8
        reasons.push(`Adds ${act.category.toLowerCase()} variety`)
      } else {
        reasons.push(`New for this day`)
      }
    } else {
      score -= dayCount * 6
    }

    // 4. Slot duration sanity (easier to fit 1-3h slots)
    if (act.durationMinutes !== null) {
      if (act.durationMinutes <= 180) {
        score += 5
      } else if (act.durationMinutes >= 360) {
        score -= 2
      }
    }

    scored.push({
      ...act,
      fitsBudget,
      score: Math.round(score * 100) / 100,
      reasons: reasons.slice(0, 3),
    })
  }

  scored.sort((a, b) => {
    if (a.fitsBudget !== b.fitsBudget) return a.fitsBudget ? -1 : 1
    if (b.score !== a.score) return b.score - a.score
    const aCost = a.estimatedCost ? parseFloat(a.estimatedCost) : 0
    const bCost = b.estimatedCost ? parseFloat(b.estimatedCost) : 0
    if (aCost !== bCost) return aCost - bCost
    return a.name.localeCompare(b.name)
  })

  return {
    suggestions: scored.slice(0, Math.max(1, Math.min(limit, 20))),
    totalCandidates: unscheduled.length,
  }
}

/**
 * Estimates a friendly remaining budget string from trip budget + current spend.
 */
export function computeRemainingBudgetNumber(
  totalBudget: string | number | null | undefined,
  totalSpent: number
): number | null {
  if (totalBudget === null || totalBudget === undefined || totalBudget === '') {
    return null
  }
  const budget = typeof totalBudget === 'string' ? parseFloat(totalBudget) : totalBudget
  if (!Number.isFinite(budget)) return null
  return Math.round((budget - totalSpent) * 100) / 100
}
