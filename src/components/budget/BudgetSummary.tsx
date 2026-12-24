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
import { formatAmount, budgetUtilisationPercent } from '@/lib/utils/budget'
import { BudgetProgressRing } from './BudgetProgressRing'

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

  const isOverBudget = remainingNum !== null && remainingNum < 0
  const utilPercent = budgetUtilisationPercent(summary.totalEstimated, summary.totalBudget)

  // Average daily expense
  const averageDaily = daysCount > 0 ? (totalEstimatedNum / daysCount).toFixed(2) : '0.00'

  // Progress bar color
  let progressColor = 'bg-[#14243A]'
  if (utilPercent !== null) {
    if (utilPercent > 90 || isOverBudget) progressColor = 'bg-red-500'
    else if (utilPercent > 75) progressColor = 'bg-[#C6A66B]/150'
    else progressColor = 'bg-[#879786]/150'
  }

  return (
    <div className="space-y-4">
      {/* Over-Budget Alert */}
      {isOverBudget && (
        <div className="rounded-2xl border border-red-200 bg-red-50/90 p-4 text-red-800 flex items-start gap-3 shadow-sm animate-pulse">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <h4 className="font-bold text-sm text-red-900">Budget Limit Exceeded</h4>
            <p className="mt-0.5">
              Your estimated expenses exceed your allocated trip budget by{' '}
              <span className="font-bold">{formatAmount(Math.abs(remainingNum!), curr)}</span>.
              Review your scheduled activities or increase your trip budget limit.
            </p>
          </div>
        </div>
      )}

      {/* 4 Stat Cards + Daily Progress Ring */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Circular Budget Ring */}
        <div className="rounded-2xl border border-[#EAE5DA] bg-white p-5 shadow-luxury flex items-center justify-center">
          <BudgetProgressRing
            percent={utilPercent}
            label="Budget Used"
            sublabel={`${formatAmount(averageDaily, curr)} / day avg`}
          />
        </div>
        {/* Total Budget */}
        <div className="rounded-2xl border border-[#EAE5DA]/80 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#77808C]">
              Trip Budget
            </span>
            <div className="h-9 w-9 rounded-xl bg-[#F8F6F1] text-[#263F5B] flex items-center justify-center">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#14243A] mt-2">
            {totalBudgetNum !== null ? formatAmount(totalBudgetNum, curr) : 'No limit set'}
          </p>
          <span className="text-xs text-[#77808C] mt-1 block">Total planned budget</span>
        </div>

        {/* Total Estimated */}
        <div className="rounded-2xl border border-[#EAE5DA]/80 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#77808C]">
              Total Estimated
            </span>
            <div className="h-9 w-9 rounded-xl bg-[#C6A66B]/15 text-[#A8894F] flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#14243A] mt-2">
            {formatAmount(totalEstimatedNum, curr)}
          </p>
          <span className="text-xs text-[#77808C] mt-1 block">From activities & expenses</span>
        </div>

        {/* Total Paid */}
        <div className="rounded-2xl border border-[#EAE5DA]/80 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#77808C]">
              Total Paid
            </span>
            <div className="h-9 w-9 rounded-xl bg-[#879786]/15 text-[#6D7D6C] flex items-center justify-center">
              <CreditCard className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#6D7D6C] mt-2">
            {formatAmount(totalPaidNum, curr)}
          </p>
          <span className="text-xs text-[#77808C] mt-1 block">Already paid or settled</span>
        </div>

        {/* Remaining */}
        <div
          className={`rounded-2xl border p-5 shadow-sm hover:shadow-md transition-shadow ${
            isOverBudget
              ? 'border-red-200 bg-red-50/50'
              : 'border-[#EAE5DA]/80 bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#77808C]">
              Remaining Budget
            </span>
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                isOverBudget ? 'bg-red-100 text-red-600' : 'bg-[#879786]/15 text-[#6D7D6C]'
              }`}
            >
              {isOverBudget ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
            </div>
          </div>
          <p
            className={`text-2xl font-black mt-2 ${
              remainingNum === null
                ? 'text-[#14243A]'
                : isOverBudget
                ? 'text-red-600'
                : 'text-[#6D7D6C]'
            }`}
          >
            {remainingNum !== null ? formatAmount(remainingNum, curr) : '—'}
          </p>
          <span className="text-xs text-[#77808C] mt-1 block">
            {isOverBudget ? 'Over allocated budget' : 'Left to spend'}
          </span>
        </div>
      </div>

      {/* Budget Utilisation Progress Bar & Daily Average */}
      <div className="rounded-2xl border border-[#EAE5DA]/80 bg-white p-5 shadow-sm space-y-4">
        {totalBudgetNum !== null && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#252A31] flex items-center gap-1.5">
                <PieChart className="h-4 w-4 text-[#14243A]" />
                Budget Utilisation
              </span>
              <span className={isOverBudget ? 'text-red-600 font-bold' : 'text-[#14243A]'}>
                {utilPercent?.toFixed(1)}% used
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-[#F1EDE4] h-3 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                style={{ width: `${Math.min(utilPercent || 0, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Daily metrics row */}
        <div className="flex flex-wrap items-center justify-between pt-3 border-t border-[#EAE5DA] text-xs text-[#77808C] gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#77808C]" />
            <span>Average Daily Spend:</span>
            <span className="font-bold text-[#14243A]">{formatAmount(averageDaily, curr)} / day</span>
          </div>

          <div className="flex items-center gap-2">
            <span>Expenses Tracked:</span>
            <span className="font-bold text-[#14243A]">{summary.items.length} items</span>
          </div>
        </div>
      </div>
    </div>
  )
}
