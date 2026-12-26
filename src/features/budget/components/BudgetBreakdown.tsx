'use client'

// ============================================================
// BudgetBreakdown Component
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState } from 'react'
import {
  Hotel,
  Plane,
  UtensilsCrossed,
  Ticket,
  ShoppingBag,
  MoreHorizontal,
  Plus,
  Check,
  Search,
  Filter,
  ArrowUpDown,
  Tag,
} from 'lucide-react'
import type { BudgetCategory, BudgetItem, BudgetSummary as BudgetSummaryType } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { formatAmount } from '@/lib/utils/budget'
import { ALL_BUDGET_CATEGORIES } from '@/lib/utils/budget'

export const BUDGET_CATEGORY_ICONS: Record<BudgetCategory, React.ComponentType<{ className?: string }>> = {
  ACCOMMODATION: Hotel,
  TRANSPORT: Plane,
  FOOD: UtensilsCrossed,
  ACTIVITY: Ticket,
  SHOPPING: ShoppingBag,
  OTHER: MoreHorizontal,
}

export const BUDGET_CATEGORY_COLORS: Record<BudgetCategory, { bg: string; bar: string; text: string; light: string }> = {
  ACCOMMODATION: { bg: 'bg-indigo-50', bar: 'bg-indigo-500', text: 'text-indigo-700', light: 'bg-indigo-100' },
  TRANSPORT: { bg: 'bg-[#F8F6F1]', bar: 'bg-[#263F5B]', text: 'text-[#14243A]', light: 'bg-blue-100' },
  FOOD: { bg: 'bg-[#C6A66B]/15', bar: 'bg-[#C6A66B]', text: 'text-amber-800', light: 'bg-amber-100' },
  ACTIVITY: { bg: 'bg-[#879786]/15', bar: 'bg-[#879786]', text: 'text-[#4D5D4C]', light: 'bg-emerald-100' },
  SHOPPING: { bg: 'bg-pink-50', bar: 'bg-pink-500', text: 'text-pink-700', light: 'bg-pink-100' },
  OTHER: { bg: 'bg-[#F8F6F1]', bar: 'bg-[#77808C]', text: 'text-[#252A31]', light: 'bg-[#F1EDE4]' },
}

interface BudgetBreakdownProps {
  summary: BudgetSummaryType
  currency?: string
  onOpenAddExpenseModal: () => void
  /** Viewers can't add expenses or change paid status */
  readOnly?: boolean
  onTogglePaidStatus?: (item: BudgetItem) => Promise<void>
}

export function BudgetBreakdown({
  summary,
  currency = 'USD',
  onOpenAddExpenseModal,
  onTogglePaidStatus,
  readOnly = false,
}: BudgetBreakdownProps) {
  const curr = summary.currency || currency
  const totalEstimated = parseFloat(summary.totalEstimated || '0')

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'UNPAID'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [paidError, setPaidError] = useState<string | null>(null)

  const handleTogglePaid = (item: BudgetItem) => {
    setPaidError(null)
    onTogglePaidStatus?.(item).catch((err: unknown) => {
      const reason = err instanceof Error ? err.message : 'Please try again.'
      setPaidError(`"${item.label}" was not saved, so the change was undone. ${reason}`)
    })
  }

  // Filter items
  const filteredItems = summary.items.filter((item) => {
    if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false
    if (statusFilter === 'PAID' && !item.isPaid) return false
    if (statusFilter === 'UNPAID' && item.isPaid) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    }
    return true
  })

  return (
    <div className="space-y-6">
      {/* Category Breakdown Cards */}
      <div className="rounded-2xl border border-[#EAE5DA]/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-[#14243A] uppercase tracking-wider">
          Expenses by Category
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {ALL_BUDGET_CATEGORIES.map((cat) => {
            const Icon = BUDGET_CATEGORY_ICONS[cat]
            const colors = BUDGET_CATEGORY_COLORS[cat]
            const amountStr = summary.byCategory[cat] || '0.00'
            const amount = parseFloat(amountStr)
            const percentage = totalEstimated > 0 ? ((amount / totalEstimated) * 100).toFixed(1) : '0.0'

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(categoryFilter === cat ? 'ALL' : cat)}
                className={`
                  p-3 rounded-xl border text-left transition-all
                  ${
                    categoryFilter === cat
                      ? 'border-[#263F5B] bg-[#F8F6F1]/50 ring-2 ring-primary-500/20'
                      : 'border-[#EAE5DA]/80 hover:border-[#EAE5DA] bg-white hover:bg-[#F8F6F1]'
                  }
                `}
              >
                <div className="flex items-center justify-between">
                  <div className={`h-8 w-8 rounded-lg ${colors.bg} ${colors.text} flex items-center justify-center`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-bold text-muted">{percentage}%</span>
                </div>

                <div className="mt-2.5">
                  <span className="text-xs font-semibold text-muted block capitalize">
                    {cat.toLowerCase()}
                  </span>
                  <p className="text-sm font-bold text-[#14243A] mt-0.5">{formatAmount(amount, curr)}</p>
                </div>

                {/* Mini progress bar */}
                <div className="w-full bg-[#F1EDE4] h-1.5 rounded-full overflow-hidden mt-2">
                  <div
                    className={`h-full rounded-full ${colors.bar}`}
                    style={{ width: `${Math.min(parseFloat(percentage), 100)}%` }}
                  />
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Itemized Expenses Table / List */}
      <div className="rounded-2xl border border-[#EAE5DA]/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        {/* Header & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#14243A]">Itemized Expenses</h3>
            <p className="text-sm text-muted mt-0.5">
              Showing {filteredItems.length} of {summary.items.length} total entries
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search expense..."
                className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#EAE5DA] focus:ring-2 focus:ring-primary-500 focus:outline-none w-40 sm:w-48 bg-white"
              />
            </div>

            {/* Paid filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'PAID' | 'UNPAID')}
              className="text-xs rounded-lg border border-[#EAE5DA] py-1.5 px-2.5 bg-white text-[#252A31] focus:ring-2 focus:ring-primary-500 focus:outline-none"
            >
              <option value="ALL">All Status</option>
              <option value="PAID">Paid Only</option>
              <option value="UNPAID">Unpaid Only</option>
            </select>

            {/* Add Expense Button */}
            {!readOnly && (
              <Button
                size="sm"
                onClick={onOpenAddExpenseModal}
                className="h-8 text-xs font-semibold px-3"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Expense
              </Button>
            )}
          </div>
        </div>

        {paidError && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 break-words">
            {paidError}
          </p>
        )}

        {/* Expenses List */}
        {filteredItems.length === 0 ? (
          <div className="py-12 text-center rounded-xl border border-dashed border-[#EAE5DA] bg-[#F8F6F1]/50 space-y-2">
            <Tag className="h-8 w-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-[#252A31]">No expenses found</p>
            <p className="text-sm text-muted max-w-xs mx-auto">
              Add activities with estimated costs to your itinerary or add standalone budget expenses (flights, hotel, etc.).
            </p>
            {!readOnly && (
              <Button size="sm" onClick={onOpenAddExpenseModal} className="mt-2 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Add Standalone Expense
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-cards w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#EAE5DA] bg-[#F8F6F1]/70 text-muted font-semibold">
                  <th className="py-3 px-3 rounded-l-lg">Expense Item</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 px-3 text-center rounded-r-lg">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const Icon = BUDGET_CATEGORY_ICONS[item.category] || MoreHorizontal
                  const colors = BUDGET_CATEGORY_COLORS[item.category] || BUDGET_CATEGORY_COLORS.OTHER

                  return (
                    <tr key={item.id} className="hover:bg-[#F8F6F1]/80 transition-colors">
                      {/* Title / Label */}
                      <td data-title className="py-3 px-3 font-semibold text-[#14243A]">
                        {item.label}
                      </td>

                      {/* Category Badge */}
                      <td data-label="Category" className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium ${colors.bg} ${colors.text} border border-[#EAE5DA]/50`}
                        >
                          <Icon className="h-3 w-3" />
                          <span className="capitalize">{item.category.toLowerCase()}</span>
                        </span>
                      </td>

                      {/* Itinerary Link */}
                      <td data-label="Type" className="py-3 px-3 text-muted">
                        {item.itineraryItemId ? (
                          <span className="inline-flex items-center gap-1 text-xs text-[#14243A] bg-[#F8F6F1] px-2 py-0.5 rounded">
                            Activity Linked
                          </span>
                        ) : (
                          <span className="text-xs text-muted">Standalone</span>
                        )}
                      </td>

                      {/* Amount */}
                      <td data-label="Amount" className="py-3 px-3 text-right font-bold text-[#14243A]">
                        {formatAmount(item.amount, item.currency || curr)}
                      </td>

                      {/* Paid / Unpaid Toggle */}
                      <td data-label="Status" className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleTogglePaid(item)}
                          disabled={readOnly}
                          className={`
                            inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-all justify-center
                            ${
                              item.isPaid
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-[#F1EDE4] text-muted hover:bg-slate-200'
                            }
                          `}
                          title="Click to toggle paid/unpaid status"
                        >
                          {item.isPaid ? (
                            <>
                              <Check className="h-3 w-3 text-[#4D5D4C]" />
                              <span>Paid</span>
                            </>
                          ) : (
                            <span>Unpaid</span>
                          )}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
