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
import { formatAmount, budgetUtilisationPercent, getBudgetAlert } from '@/lib/utils/budget'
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

  const alert = getBudgetAlert(summary.totalEstimated, summary.totalBudget)
  const progressColor = !alert ? 'bg-[#879786]' : alert.level === 'near' ? 'bg-[#C6A66B]' : 'bg-red-500'
  const usedPercent = alert?.percent ?? utilPercent

  // Planned against paid
  const paidPercent = totalEstimatedNum > 0 ? Math.min(Math.floor((totalPaidNum / totalEstimatedNum) * 100), 100) : 0
  const stillToPay = Math.max(totalEstimatedNum - totalPaidNum, 0)

  return (
    <div className="space-y-4">
      {/* Budget alert at 80% and 100% */}
      {alert && (
        <div
          role="alert"
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm shadow-sm ${
            alert.level === 'near' ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="min-w-0">
            <h4 className="font-bold">
              {alert.level === 'over'
                ? 'Over budget'
                : alert.level === 'reached'
                ? 'Budget fully used'
                : `${alert.percent}% of your budget is planned`}
            </h4>
            <p className="mt-0.5">
              {alert.level === 'over'
                ? `Your plans cost ${formatAmount(Math.abs(remainingNum ?? 0), curr)} more than your budget of ${formatAmount(totalBudgetNum ?? 0, curr)}.`
                : alert.level === 'reached'
                ? 'Your plans use all of it. Anything you add will go over.'
                : `You have ${formatAmount(remainingNum ?? 0, curr)} left.`}{' '}
              Paid so far: {formatAmount(totalPaidNum, curr)}.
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
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              Trip Budget
            </span>
            <div className="h-9 w-9 rounded-xl bg-[#F8F6F1] text-[#263F5B] flex items-center justify-center shrink-0">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#14243A] mt-2">
            {totalBudgetNum !== null ? formatAmount(totalBudgetNum, curr) : 'No limit set'}
          </p>
          <span className="text-xs text-muted mt-1 block">Total planned budget</span>
        </div>

        {/* Total Estimated */}
        <div className="rounded-2xl border border-[#EAE5DA]/80 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              Total Estimated
            </span>
            <div className="h-9 w-9 rounded-xl bg-[#C6A66B]/15 text-[#A8894F] flex items-center justify-center shrink-0">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#14243A] mt-2">
            {formatAmount(totalEstimatedNum, curr)}
          </p>
          <span className="text-xs text-muted mt-1 block">From activities & expenses</span>
        </div>

        {/* Total Paid */}
        <div className="rounded-2xl border border-[#EAE5DA]/80 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              Total Paid
            </span>
            <div className="h-9 w-9 rounded-xl bg-[#879786]/15 text-sage-ink flex items-center justify-center shrink-0">
              <CreditCard className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-sage-ink mt-2">
            {formatAmount(totalPaidNum, curr)}
          </p>
          <span className="text-xs text-muted mt-1 block">Already paid or settled</span>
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
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              Remaining Budget
            </span>
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                isOverBudget ? 'bg-red-100 text-red-600' : 'bg-[#879786]/15 text-sage-ink'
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
                : 'text-sage-ink'
            }`}
          >
            {remainingNum !== null ? formatAmount(remainingNum, curr) : '—'}
          </p>
          <span className="text-xs text-muted mt-1 block">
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
                {usedPercent === null ? '—' : `${Math.floor(usedPercent)}% used`}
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

        {/* Planned against paid */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-[#252A31]">
              <CreditCard className="h-4 w-4 text-[#14243A]" />
              Planned against paid
            </span>
            <span className="text-[#14243A]">{paidPercent}% paid</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#F1EDE4]">
            <div className="h-full rounded-full bg-[#14243A]" style={{ width: `${paidPercent}%` }} />
          </div>
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
            {[
              ['Planned', totalEstimatedNum],
              ['Paid', totalPaidNum],
              ['Still to pay', stillToPay],
            ].map(([label, amount]) => (
              <div key={label} className="flex gap-1.5">
                <dt>{label}:</dt>
                <dd className="font-semibold text-[#14243A]">{formatAmount(amount, curr)}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Daily metrics row */}
        <div className="flex flex-wrap items-center justify-between pt-3 border-t border-[#EAE5DA] text-xs text-muted gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted" />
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
