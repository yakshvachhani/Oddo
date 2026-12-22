'use client'

// ============================================================
// PrintableItinerary Component (PDF / Print Layout)
// Shown exclusively when printing or saving as PDF (`print:block`).
// ============================================================

import React from 'react'
import type { BudgetSummary, ItineraryDay, Trip } from '@/types'
import { ACTIVITY_CATEGORY_LABELS, BUDGET_CATEGORY_LABELS, TRIP_STATUS_LABELS } from '@/types'
import {
  formatDisplayDate,
  formatDuration,
  formatLongDate,
  formatTimeRange,
  tripDurationDays,
} from '@/lib/utils/date'
import { ALL_BUDGET_CATEGORIES, formatAmount, isBudgetOverspent } from '@/lib/utils/budget'

interface PrintableItineraryProps {
  trip: Trip & { owner?: { fullName: string | null } }
  days: ItineraryDay[]
  budgetSummary?: BudgetSummary | null
  includePrivateNotes?: boolean
}

export function PrintableItinerary({
  trip,
  days,
  budgetSummary = null,
  includePrivateNotes = false,
}: PrintableItineraryProps) {
  const durationDays = tripDurationDays(trip.startDate, trip.endDate)
  const distinctCities = Array.from(
    new Set(days.filter((d) => d.city?.name).map((d) => `${d.city!.name}, ${d.city!.country}`))
  )
  const totalActivities = days.reduce((sum, day) => sum + day.items.length, 0)
  const isOverBudget = budgetSummary ? isBudgetOverspent(budgetSummary.remaining) : false

  return (
    <div className="hidden print:block text-slate-900 bg-white space-y-6">
      {/* Header */}
      <header className="border-b-2 border-slate-900 pb-4 space-y-2">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
              GlobeTrotter Travel Itinerary
            </p>
            <h1 className="text-2xl font-black text-slate-900 mt-0.5">{trip.title}</h1>
          </div>
          <span className="border border-slate-400 rounded px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-800">
            {TRIP_STATUS_LABELS[trip.status] ?? trip.status}
          </span>
        </div>

        {trip.description && (
          <p className="text-xs text-slate-700 leading-relaxed">{trip.description}</p>
        )}

        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-700 pt-1">
          <span>
            <strong>Dates:</strong> {formatDisplayDate(trip.startDate)} – {formatDisplayDate(trip.endDate)} ({durationDays} days)
          </span>
          <span>
            <strong>Activities:</strong> {totalActivities}
          </span>
          {distinctCities.length > 0 && (
            <span>
              <strong>Destinations:</strong> {distinctCities.join(' · ')}
            </span>
          )}
          {trip.owner?.fullName && (
            <span>
              <strong>Curated by:</strong> {trip.owner.fullName}
            </span>
          )}
        </div>
      </header>

      {/* Budget Summary (when available — omitted on public share links if hidden) */}
      {budgetSummary && (
        <section className="border border-slate-300 rounded-lg p-4 space-y-3 break-inside-avoid">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
              Budget Summary
            </h2>
            {isOverBudget && budgetSummary.remaining !== null && (
              <span className="text-[11px] font-bold text-red-700 border border-red-300 bg-red-50 px-2 py-0.5 rounded">
                OVER BUDGET BY {formatAmount(Math.abs(parseFloat(budgetSummary.remaining)), budgetSummary.currency)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-4 gap-3 text-xs">
            <div className="border border-slate-200 rounded p-2">
              <p className="text-[10px] uppercase text-slate-500 font-semibold">Trip Budget</p>
              <p className="text-sm font-bold mt-0.5">
                {budgetSummary.totalBudget
                  ? formatAmount(budgetSummary.totalBudget, budgetSummary.currency)
                  : 'No limit'}
              </p>
            </div>
            <div className="border border-slate-200 rounded p-2">
              <p className="text-[10px] uppercase text-slate-500 font-semibold">Estimated</p>
              <p className="text-sm font-bold mt-0.5">
                {formatAmount(budgetSummary.totalEstimated, budgetSummary.currency)}
              </p>
            </div>
            <div className="border border-slate-200 rounded p-2">
              <p className="text-[10px] uppercase text-slate-500 font-semibold">Paid</p>
              <p className="text-sm font-bold mt-0.5">
                {formatAmount(budgetSummary.totalPaid, budgetSummary.currency)}
              </p>
            </div>
            <div className="border border-slate-200 rounded p-2">
              <p className="text-[10px] uppercase text-slate-500 font-semibold">Remaining</p>
              <p className={`text-sm font-bold mt-0.5 ${isOverBudget ? 'text-red-700' : 'text-slate-900'}`}>
                {budgetSummary.remaining !== null
                  ? formatAmount(budgetSummary.remaining, budgetSummary.currency)
                  : '—'}
              </p>
            </div>
          </div>

          {/* Category breakdown */}
          <div className="grid grid-cols-3 gap-x-4 gap-y-1 text-[11px] pt-1">
            {ALL_BUDGET_CATEGORIES.map((category) => (
              <div key={category} className="flex justify-between border-b border-dotted border-slate-200 py-0.5">
                <span className="text-slate-600">{BUDGET_CATEGORY_LABELS[category]}</span>
                <span className="font-semibold">
                  {formatAmount(budgetSummary.byCategory[category] || '0.00', budgetSummary.currency)}
                </span>
              </div>
            ))}
          </div>

          {/* Itemized expenses */}
          {budgetSummary.items.length > 0 && (
            <table className="w-full text-[11px] border-collapse mt-2">
              <thead>
                <tr className="border-b border-slate-300 text-left text-slate-600">
                  <th className="py-1 pr-2">Item</th>
                  <th className="py-1 px-2">Category</th>
                  <th className="py-1 px-2 text-right">Amount</th>
                  <th className="py-1 pl-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {budgetSummary.items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="py-1 pr-2 font-medium">{item.label}</td>
                    <td className="py-1 px-2 text-slate-600">
                      {BUDGET_CATEGORY_LABELS[item.category] ?? item.category}
                    </td>
                    <td className="py-1 px-2 text-right font-semibold">
                      {formatAmount(item.amount, item.currency || budgetSummary.currency)}
                    </td>
                    <td className="py-1 pl-2 text-right">
                      {item.isPaid
                        ? `Paid${item.paidAt ? ` (${formatDisplayDate(item.paidAt.slice(0, 10))})` : ''}`
                        : 'Unpaid'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* Day-by-Day Itinerary */}
      <section className="space-y-4">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
          Day-by-Day Itinerary
        </h2>

        {days.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No itinerary days available.</p>
        ) : (
          days.map((day) => (
            <article
              key={day.id}
              className="border border-slate-300 rounded-lg overflow-hidden break-inside-avoid"
            >
              <div className="bg-slate-100 border-b border-slate-300 px-3.5 py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold text-slate-900">
                    Day {day.dayNumber}: {formatLongDate(day.date)}
                  </span>
                  {day.city && (
                    <span className="text-xs text-slate-700 ml-2">
                      — {day.city.name}, {day.city.country}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium text-slate-600">
                  {day.items.length} {day.items.length === 1 ? 'activity' : 'activities'}
                </span>
              </div>

              <div className="p-3.5 space-y-2.5">
                {includePrivateNotes && day.notes && (
                  <p className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                    <strong>Day Notes:</strong> {day.notes}
                  </p>
                )}

                {day.items.length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">No activities scheduled.</p>
                ) : (
                  <ol className="space-y-2">
                    {day.items.map((item) => (
                      <li
                        key={item.id}
                        className="border-l-2 border-slate-400 pl-3 py-0.5 text-xs space-y-0.5"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <div className="font-bold text-slate-900">
                            {item.title}
                            <span className="ml-2 text-[10px] font-semibold uppercase text-slate-500">
                              [{ACTIVITY_CATEGORY_LABELS[item.category] ?? item.category}]
                            </span>
                          </div>
                          {item.estimatedCost && (
                            <span className="text-[11px] font-semibold text-slate-800 shrink-0">
                              {formatAmount(item.estimatedCost, item.currency || trip.currency)}
                            </span>
                          )}
                        </div>

                        {(item.startTime || item.durationMinutes) && (
                          <p className="text-[11px] text-slate-600">
                            {item.startTime ? formatTimeRange(item.startTime, item.endTime) : 'Flexible time'}
                            {item.durationMinutes ? ` · ${formatDuration(item.durationMinutes)}` : ''}
                          </p>
                        )}

                        {item.description && (
                          <p className="text-[11px] text-slate-700 leading-snug">{item.description}</p>
                        )}

                        {includePrivateNotes && item.notes && (
                          <p className="text-[11px] text-slate-600 italic">Note: {item.notes}</p>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </article>
          ))
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 pt-2 text-[10px] text-slate-500 flex justify-between">
        <span>Generated with GlobeTrotter</span>
        <span>Printed on {new Date().toLocaleDateString()}</span>
      </footer>
    </div>
  )
}
