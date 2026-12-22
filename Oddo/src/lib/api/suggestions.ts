// ============================================================
// Feature 6: Suggestions API Client
// ============================================================

import { apiClient } from './client'
import type { SuggestionsResponse, SuggestionQueryOptions } from '@/types/suggestions'

export async function getDaySuggestions(
  tripId: string,
  dayId: string,
  options: SuggestionQueryOptions = {}
): Promise<SuggestionsResponse> {
  return apiClient<SuggestionsResponse>(
    `/api/trips/${tripId}/itinerary/days/${dayId}/suggestions`,
    {
      params: {
        category: options.category,
        limit: options.limit,
        includeOverBudget:
          options.includeOverBudget !== undefined
            ? String(options.includeOverBudget)
            : undefined,
      },
    }
  )
}
