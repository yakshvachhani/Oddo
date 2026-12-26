'use client'

// ============================================================
// useBudget Hook
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import useSWR from 'swr'
import { apiClient } from '@/lib/api/client'
import { optimisticToggle } from '@/lib/utils/optimistic'
import type {
  ApiResponse,
  BudgetSummary,
  BudgetItem,
  CreateBudgetItemRequest,
} from '@/types'

const fetcher = async (url: string) => {
  const res = await fetch(url)
  const json: ApiResponse<BudgetSummary> = await res.json()
  if (!res.ok || json.error) {
    throw new Error(json.error || 'Failed to fetch budget summary')
  }
  return json.data
}

export function useBudget(tripId: string | undefined | null) {
  const url = tripId ? `/api/trips/${tripId}/budget` : null
  const { data, error, isLoading, mutate } = useSWR(url, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
  })

  /**
   * Add a standalone budget expense item
   */
  const addBudgetItem = async (itemData: CreateBudgetItemRequest): Promise<BudgetItem> => {
    if (!tripId) throw new Error('Trip ID is required')

    const res = await fetch(`/api/trips/${tripId}/budget`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemData),
    })

    const json: ApiResponse<BudgetItem> = await res.json()
    if (!res.ok || json.error || !json.data) {
      throw new Error(json.error || 'Failed to add budget item')
    }

    await mutate()
    return json.data
  }

  /**
   * Toggle paid status of a budget item. Rejects, with the screen put back, if it wasn't saved.
   */
  const togglePaidStatus = async (item: BudgetItem): Promise<void> => {
    if (!tripId) throw new Error('Trip ID is required')

    const setPaid = (isPaid: boolean, paidAt: string | null) => (summary: BudgetSummary): BudgetSummary => {
      const items = summary.items.map((i) => (i.id === item.id ? { ...i, isPaid, paidAt } : i))
      const totalPaid = items.filter((i) => i.isPaid).reduce((sum, i) => sum + parseFloat(i.amount), 0)
      return { ...summary, items, totalPaid: totalPaid.toFixed(2) }
    }
    const isPaid = !item.isPaid
    const paidAt = isPaid ? new Date().toISOString() : null

    await optimisticToggle(
      mutate,
      setPaid(isPaid, paidAt),
      setPaid(item.isPaid, item.paidAt),
      () => apiClient(`/api/trips/${tripId}/budget/${item.id}`, { method: 'PATCH', body: JSON.stringify({ isPaid, paidAt }) })
    )
  }

  return {
    summary: data ?? null,
    items: data?.items ?? [],
    isLoading,
    isError: !!error,
    error: error ? (error instanceof Error ? error.message : 'Error loading budget') : null,
    mutate,
    addBudgetItem,
    togglePaidStatus,
  }
}
