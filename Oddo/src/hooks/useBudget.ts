'use client'

// ============================================================
// useBudget Hook
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import { useState } from 'react'
import useSWR from 'swr'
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
  const [togglingItemId, setTogglingItemId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  /**
   * Add a standalone budget expense item
   */
  const addBudgetItem = async (itemData: CreateBudgetItemRequest): Promise<BudgetItem> => {
    if (!tripId) throw new Error('Trip ID is required')
    setActionError(null)

    const res = await fetch(`/api/trips/${tripId}/budget`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemData),
    })

    const json: ApiResponse<BudgetItem> = await res.json()
    if (!res.ok || json.error || !json.data) {
      const msg = json.error || 'Failed to add budget item'
      setActionError(msg)
      throw new Error(msg)
    }

    await mutate()
    return json.data
  }

  /**
   * Toggle paid status (isPaid / paidAt) of a budget item with optimistic update and rollback
   */
  const togglePaidStatus = async (item: BudgetItem): Promise<void> => {
    if (!tripId) throw new Error('Trip ID is required')

    const nextIsPaid = !item.isPaid
    const nextPaidAt = nextIsPaid ? new Date().toISOString() : null
    const previousData = data

    setActionError(null)
    setTogglingItemId(item.id)

    if (data) {
      const updatedItems = data.items.map((i) =>
        i.id === item.id ? { ...i, isPaid: nextIsPaid, paidAt: nextPaidAt } : i
      )
      const totalPaid = updatedItems
        .filter((i) => i.isPaid)
        .reduce((sum, i) => sum + parseFloat(i.amount), 0)
        .toFixed(2)

      await mutate({ ...data, items: updatedItems, totalPaid }, false)
    }

    try {
      const res = await fetch(`/api/trips/${tripId}/budget/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPaid: nextIsPaid, paidAt: nextPaidAt }),
      })

      const json: ApiResponse<BudgetItem> = await res.json()
      if (!res.ok || json.error) {
        throw new Error(json.error || 'Failed to update payment status')
      }

      await mutate()
    } catch (err: unknown) {
      // Roll back optimistic update on failure
      if (previousData) {
        await mutate(previousData, false)
      } else {
        await mutate()
      }
      const msg = err instanceof Error ? err.message : 'Failed to update payment status'
      setActionError(msg)
    } finally {
      setTogglingItemId(null)
    }
  }

  return {
    summary: data ?? null,
    items: data?.items ?? [],
    isLoading,
    isError: !!error,
    error: error ? (error instanceof Error ? error.message : 'Error loading budget') : null,
    actionError,
    clearActionError: () => setActionError(null),
    togglingItemId,
    mutate,
    addBudgetItem,
    togglePaidStatus,
  }
}
