'use client'

// ============================================================
// BudgetSummary Component
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React from 'react'
import {
  DollarSign,
  TrendingUp,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  PieChart,
} from 'lucide-react'
import type { BudgetSummary as BudgetSummaryType } from '@/types'
import {
  formatAmount,
  budgetUtilisationPercent,
  budgetRawUtilisationPercent,
  isBudgetOverspent,
} from '@/lib/utils/budget'

interface BudgetSummaryProps {
  summary: BudgetSummaryType | null
  currency?: string
  daysCount?: number
}

export function BudgetSummary({ summary, currency = 'USD', daysCount = 1 }: BudgetSummaryProps) {
  if (!summary) return null

  const curr = summary.currency || currency
  const totalBudgetNum = summary.totalBudget ? parseFloat(summary.totalBudget) : null
  const totalEstimatedNum = parseFloat(summary.totalEstimated || '0')
  const totalPaidNum = parseFloat(summary.totalPaid || '0')
  const remainingNum = summary.remaining !== null ? parseFloat(summary.remaining) : null

  const isOverBudget = isBudgetOverspent(summary.remaining)
  const utilPercent = budgetUtilisationPercent(summary.totalEstimated, summary.totalBudget)
  const rawUtilPercent = budgetRawUtilisationPercent(summary.totalEstimated, summary.totalBudget)
  const unpaidNum = Math.max(totalEstimatedNum - totalPaidNum, 0)

  // Average daily expense
  const averageDaily = daysCount > 0 ? (totalEstimatedNum / daysCount).toFixed(2) : '0.00'

  // Progress bar color
  let progressColor = 'bg-primary-600'
  if (utilPercent !== null) {
    if (utilPercent > 90 || isOverBudget) progressColor = 'bg-red-500'
    else if (utilPercent > 75) progressColor = 'bg-amber-500'
    else progressColor = 'bg-emerald-500'
  }

  return (
    <div className="space-y-4">
      {/* Over-Budget Alert */}
      {isOverBudget && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-red-900 flex items-start gap-3 shadow-sm"
        >
          <div className="h-9 w-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="text-xs sm:text-sm space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-extrabold text-red-900">Overspend Alert: Budget Limit Exceeded</h4>
              {rawUtilPercent !== null && (
                <span className="inline-flex items-center rounded-full bg-red-600 text-white text-[11px] font-bold px-2 py-0.5">
                  {rawUtilPercent.toFixed(0)}% of budget
                </span>
              )}
            </div>
            <p className="text-red-800">
              Your estimated expenses exceed your allocated trip budget by{' '}
              <span className="font-black underline decoration-red-400">
                {formatAmount(Math.abs(remainingNum!), curr)}
              </span>
              . Remaining balance: <span className="font-bold">{formatAmount(remainingNum!, curr)}</span>.
              Review your scheduled expenses or increase your trip budget limit.
            </p>
          </div>
        </div>
      )}

      {/* 4 Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Budget */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Trip Budget
            </span>
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {totalBudgetNum !== null ? formatAmount(totalBudgetNum, curr) : 'No limit set'}
          </p>
          <span className="text-xs text-slate-400 mt-1 block">Total planned budget</span>
        </div>

        {/* Total Estimated */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Estimated
            </span>
            <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {formatAmount(totalEstimatedNum, curr)}
          </p>
          <span className="text-xs text-slate-400 mt-1 block">From activities & expenses</span>
        </div>

        {/* Total Paid */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Paid
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CreditCard className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 mt-2">
            {formatAmount(totalPaidNum, curr)}
          </p>
          <span className="text-xs text-slate-400 mt-1 block">Already paid or settled</span>
        </div>

        {/* Remaining */}
        <div
          className={`rounded-2xl border p-5 shadow-sm hover:shadow-md transition-shadow ${
            isOverBudget
              ? 'border-red-200 bg-red-50/50'
              : 'border-slate-200/80 bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Remaining Budget
            </span>
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                isOverBudget ? 'bg-red-100 text-red-600' : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {isOverBudget ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
            </div>
          </div>
          <p
            className={`text-2xl font-black mt-2 ${
              remainingNum === null
                ? 'text-slate-900'
                : isOverBudget
                ? 'text-red-600'
                : 'text-emerald-600'
            }`}
          >
            {remainingNum !== null ? formatAmount(remainingNum, curr) : '—'}
          </p>
          <span className="text-xs text-slate-400 mt-1 block">
            {isOverBudget ? 'Over allocated budget' : 'Left to spend'}
          </span>
        </div>
      </div>

      {/* Budget Utilisation Progress Bar & Daily Average */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
        {totalBudgetNum !== null && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-700 flex items-center gap-1.5">
                <PieChart className="h-4 w-4 text-primary-600" />
                Budget Utilisation
              </span>
              <span className={isOverBudget ? 'text-red-600 font-bold' : 'text-slate-900'}>
                {rawUtilPercent?.toFixed(1)}% used
                {isOverBudget && rawUtilPercent !== null && (
                  <span className="ml-1">({(rawUtilPercent - 100).toFixed(1)}% over)</span>
                )}
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                style={{ width: `${Math.min(utilPercent || 0, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Daily metrics row */}
        <div className="flex flex-wrap items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-600 gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>Average Daily Spend:</span>
            <span className="font-bold text-slate-900">{formatAmount(averageDaily, curr)} / day</span>
          </div>

          <div className="flex items-center gap-2">
            <span>Unpaid Balance:</span>
            <span className="font-bold text-slate-900">{formatAmount(unpaidNum, curr)}</span>
          </div>

          <div className="flex items-center gap-2">
            <span>Expenses Tracked:</span>
            <span className="font-bold text-slate-900">{summary.items.length} items</span>
          </div>
        </div>
      </div>
    </div>
  )
}
