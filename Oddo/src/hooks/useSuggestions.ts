'use client'

// ============================================================
// Feature 6: useSuggestions Hook
// ============================================================

import useSWR from 'swr'
import { getDaySuggestions } from '@/lib/api/suggestions'
import type { SuggestionQueryOptions } from '@/types/suggestions'

export function useSuggestions(
  tripId: string | undefined | null,
  dayId: string | undefined | null,
  options: SuggestionQueryOptions = {},
  enabled = true
) {
  const key =
    enabled && tripId && dayId
      ? [
          'suggestions',
          tripId,
          dayId,
          options.category ?? 'ALL',
          options.limit ?? 6,
          options.includeOverBudget ? '1' : '0',
        ]
      : null

  const { data, error, isLoading, mutate } = useSWR(
    key,
    () => getDaySuggestions(tripId!, dayId!, options),
    {
      revalidateOnFocus: false,
    }
  )

  return {
    data: data ?? null,
    suggestions: data?.suggestions ?? [],
    remainingBudget: data?.remainingBudget ?? null,
    totalBudget: data?.totalBudget ?? null,
    currency: data?.currency ?? 'USD',
    isDayEmpty: data?.isDayEmpty ?? false,
    totalCandidates: data?.totalCandidates ?? 0,
    isLoading,
    isError: !!error,
    error: error instanceof Error ? error.message : null,
    mutate,
  }
}
