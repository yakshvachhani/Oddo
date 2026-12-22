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
 * Formats a numeric amount with the given currency symbol.
 * e.g. formatAmount(15.5, "USD") → "$15.50"
 *      formatAmount(-25, "USD")  → "-$25.00"
 */
export function formatAmount(amount: number | string, currency: string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  if (Number.isNaN(num)) return `${currency} 0.00`
  const symbols: Record<string, string> = {
    USD: '$', EUR: '€', GBP: '£', INR: '₹',
    JPY: '¥', AUD: 'A$', CAD: 'C$',
  }
  const symbol = symbols[currency] ?? currency + ' '
  const sign = num < 0 ? '-' : ''
  return `${sign}${symbol}${Math.abs(num).toFixed(2)}`
}

/**
 * Returns true when remaining budget is strictly negative (overspent).
 */
export function isBudgetOverspent(remaining: string | null): boolean {
  if (remaining === null) return false
  const val = parseFloat(remaining)
  return !Number.isNaN(val) && val < 0
}

/**
 * Computes raw (uncapped) budget utilisation percentage.
 * Returns null if totalBudget is not set or <= 0.
 */
export function budgetRawUtilisationPercent(
  totalEstimated: string,
  totalBudget: string | null
): number | null {
  if (!totalBudget) return null
  const budget = parseFloat(totalBudget)
  if (Number.isNaN(budget) || budget <= 0) return null
  return (parseFloat(totalEstimated) / budget) * 100
}

/**
 * Computes the budget utilisation percentage (0–100, capped at 100).
 * Returns null if totalBudget is not set.
 */
export function budgetUtilisationPercent(
  totalEstimated: string,
  totalBudget: string | null
): number | null {
  const raw = budgetRawUtilisationPercent(totalEstimated, totalBudget)
  if (raw === null) return null
  return Math.min(raw, 100)
}
