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

export type BudgetAlert = {
  /** near: 80% or more · reached: exactly the budget · over: more than the budget */
  level: 'near' | 'reached' | 'over'
  /** Rounded down and not capped, so 99.9% never reads as 100% */
  percent: number | null
}

/** Warns when planned spending reaches 80% and 100% of the budget. Null: nothing to warn about. */
export function getBudgetAlert(totalEstimated: string, totalBudget: string | null): BudgetAlert | null {
  if (totalBudget === null) return null
  // Compare in cents: 0.1 + 0.2 must not count as over 0.3
  const planned = Math.round(parseFloat(totalEstimated) * 100)
  const budget = Math.round(parseFloat(totalBudget) * 100)
  if (!(planned > 0) || !(budget >= 0)) return null
  if (planned * 100 < budget * 80) return null
  return {
    level: planned > budget ? 'over' : planned === budget ? 'reached' : 'near',
    percent: budget > 0 ? Math.floor((planned * 100) / budget) : null,
  }
}
