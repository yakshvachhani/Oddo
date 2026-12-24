'use client'

// ============================================================
// CostEstimatorPanel — rough "what will this trip cost" calculator.
// Pure client-side: estimateDailyTripCost uses a built-in table of average
// daily costs (USD) and the result is shown in the trip's currency.
// ============================================================

import React, { useMemo, useState } from 'react'
import { Calculator } from 'lucide-react'
import { estimateDailyTripCost, type TravelStyle } from '@/lib/utils/costEstimator'
import { convertCurrency, formatCurrency } from '@/services/currencyService'

interface CostEstimatorPanelProps {
  currency: string
  daysCount: number
  /** Pre-fills the city box, e.g. the first itinerary city */
  defaultCity?: string
}

const STYLES: Array<{ value: TravelStyle; label: string }> = [
  { value: 'BUDGET', label: 'Budget' },
  { value: 'MID_RANGE', label: 'Mid-range' },
  { value: 'LUXURY', label: 'Luxury' },
]

const ROWS: Array<{ key: 'accommodation' | 'food' | 'transport' | 'activities'; label: string }> = [
  { key: 'accommodation', label: 'Stay' },
  { key: 'food', label: 'Food' },
  { key: 'transport', label: 'Transport' },
  { key: 'activities', label: 'Activities' },
]

export function CostEstimatorPanel({ currency, daysCount, defaultCity = '' }: CostEstimatorPanelProps) {
  const [city, setCity] = useState(defaultCity)
  const [style, setStyle] = useState<TravelStyle>('MID_RANGE')
  const days = Math.max(1, daysCount)

  const estimate = useMemo(() => estimateDailyTripCost(city, style), [city, style])
  const money = (usd: number) => formatCurrency(convertCurrency(usd, estimate.currency, currency), currency)

  return (
    <section className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-luxury space-y-4" aria-label="Trip cost estimator">
      <div className="flex items-center gap-2">
        <Calculator className="h-4 w-4 text-[#C6A66B]" />
        <h2 className="text-sm font-bold text-[#14243A]">Cost estimator</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="estimator-city" className="block text-xs font-semibold text-[#252A31] mb-1">City</label>
          <input
            id="estimator-city"
            type="text"
            value={city}
            maxLength={80}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Paris, Tokyo, Bali"
            className="w-full rounded-xl border border-[#EAE5DA] px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="estimator-style" className="block text-xs font-semibold text-[#252A31] mb-1">Travel style</label>
          <select
            id="estimator-style"
            value={style}
            onChange={(e) => setStyle(e.target.value as TravelStyle)}
            className="w-full rounded-xl border border-[#EAE5DA] bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
          >
            {STYLES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <p className="text-2xl font-serif font-semibold text-[#14243A]">
          {money(estimate.dailyTotal * days)}
          <span className="ml-2 text-xs font-sans font-medium text-[#77808C]">for {days} day{days === 1 ? '' : 's'}</span>
        </p>
        <p className="text-xs text-[#77808C]">{money(estimate.dailyTotal)} per day</p>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {ROWS.map((r) => (
          <div key={r.key} className="rounded-lg bg-[#F8F6F1] border border-[#EAE5DA] px-3 py-2">
            <dt className="text-[#77808C]">{r.label} / day</dt>
            <dd className="font-bold text-[#14243A]">{money(estimate.breakdown[r.key])}</dd>
          </div>
        ))}
      </dl>

      <p className="text-[11px] text-[#77808C]">
        A rough guide from built-in average costs for a few well-known cities, with a generic figure for anywhere else.
        Converted with approximate rates. It is not saved or added to your budget.
      </p>
    </section>
  )
}
