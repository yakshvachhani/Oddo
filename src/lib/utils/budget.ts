// ============================================================
// Budget Calculation Utilities
// Owner: Yaksh
// ============================================================

import type { BudgetCategory, BudgetItem, BudgetSummary } from '@/types'

/** All budget categories in display order */
export const ALL_BUDGET_CATEGORIES: BudgetCategory[] = [
  'ACCOMMODATION',
  'TRANSPORT',
  'FOOD',
  'ACTIVITY',
  'SHOPPING',
  'OTHER',
]

/**
 * Computes a BudgetSummary from a list of BudgetItems.
 * Used by the GET /api/trips/[tripId]/budget route handler.
 */
export function computeBudgetSummary(
  tripId: string,
  currency: string,
  totalBudget: string | null,
  items: BudgetItem[]
): BudgetSummary {
  const totalEstimated = items
    .reduce((sum, item) => sum + parseFloat(item.amount), 0)
    .toFixed(2)

  const totalPaid = items
    .filter((item) => item.isPaid)
    .reduce((sum, item) => sum + parseFloat(item.amount), 0)
    .toFixed(2)

  const remaining =
    totalBudget !== null
      ? (parseFloat(totalBudget) - parseFloat(totalEstimated)).toFixed(2)
      : null

  const byCategory = ALL_BUDGET_CATEGORIES.reduce(
    (acc, cat) => {
      const catTotal = items
        .filter((item) => item.category === cat)
        .reduce((sum, item) => sum + parseFloat(item.amount), 0)
        .toFixed(2)
      acc[cat] = catTotal
      return acc
    },
    {} as Record<BudgetCategory, string>
  )

  return {
    tripId,
    currency,
    totalBudget,
    totalEstimated,
    totalPaid,
    remaining,
    byCategory,
    items,
  }
}

/**
 * The one money format used everywhere, e.g. formatAmount(1250.5, "USD") → "$1,250.50".
 * Currencies without cents (JPY) get none. Unknown codes fall back to "XYZ 12.00".
 */
export function formatAmount(amount: number | string, currency: string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  if (!Number.isFinite(num)) return '—'
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(num)
  } catch {
    return `${currency.toUpperCase()} ${num.toFixed(2)}`
  }
}

/**
 * Computes the budget utilisation percentage (0–100, capped at 100).
 * Returns null if totalBudget is not set.
 */
export function budgetUtilisationPercent(
  totalEstimated: string,
  totalBudget: string | null
): number | null {
  if (!totalBudget) return null
  const budget = parseFloat(totalBudget)
  if (budget <= 0) return null
  return Math.min((parseFloat(totalEstimated) / budget) * 100, 100)
}
