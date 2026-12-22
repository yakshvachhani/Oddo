// ============================================================
// Feature 6: Smart Activity Suggestions — Shared Types
// ============================================================

import type { Activity, ActivityCategory } from '@/types'

export type SuggestedActivity = Activity & {
  fitsBudget: boolean
  score: number
  reasons: string[]
}

export type SuggestionsResponse = {
  tripId: string
  dayId: string
  cityId: string | null
  cityName: string | null
  currency: string
  totalBudget: string | null
  remainingBudget: string | null
  isDayEmpty: boolean
  suggestions: SuggestedActivity[]
  totalCandidates: number
}

export type SuggestionQueryOptions = {
  category?: ActivityCategory
  limit?: number
  includeOverBudget?: boolean
}
