// ============================================================
// Budget API Service
// Owner: Yaksh
// ============================================================

import { apiClient } from './client'
import type {
  BudgetSummary,
  BudgetItem,
  CreateBudgetItemRequest,
  UpdateBudgetItemRequest,
} from '@/types'

export async function getBudgetSummary(tripId: string): Promise<BudgetSummary> {
  return apiClient<BudgetSummary>(`/api/trips/${tripId}/budget`)
}

export async function addBudgetItem(
  tripId: string,
  data: CreateBudgetItemRequest
): Promise<BudgetItem> {
  return apiClient<BudgetItem>(`/api/trips/${tripId}/budget`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateBudgetItem(
  tripId: string,
  itemId: string,
  data: UpdateBudgetItemRequest
): Promise<BudgetItem> {
  return apiClient<BudgetItem>(`/api/trips/${tripId}/budget/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteBudgetItem(
  tripId: string,
  itemId: string
): Promise<null> {
  return apiClient<null>(`/api/trips/${tripId}/budget/${itemId}`, {
    method: 'DELETE',
  })
}

export async function toggleBudgetItemPaid(
  tripId: string,
  item: BudgetItem
): Promise<BudgetItem> {
  const isPaid = !item.isPaid
  return updateBudgetItem(tripId, item.id, {
    isPaid,
    paidAt: isPaid ? new Date().toISOString() : null,
  })
}
