'use client'

// ============================================================
// Create New Trip Page
// Route: /trips/new
// Owner: Dhanvi / Yaksh
// ============================================================

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Calendar,
  DollarSign,
  ArrowLeft,
  Sparkles,
  Plane,
  AlertCircle,
} from 'lucide-react'
import { useTrips } from '@/hooks/useTrips'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { createTripSchema } from '@/lib/validation/trip.schema'
import type { SupportedCurrency, TripStatus } from '@/types'

const CURRENCIES: SupportedCurrency[] = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD']

export default function CreateTripPage() {
  const router = useRouter()
  const { createTrip } = useTrips()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [totalBudget, setTotalBudget] = useState('')
  const [currency, setCurrency] = useState<SupportedCurrency>('USD')
  const [status, setStatus] = useState<TripStatus>('DRAFT')

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setServerError(null)

    const budgetNum = totalBudget ? parseFloat(totalBudget) : undefined

    const result = createTripSchema.safeParse({
      title: title.trim(),
      description: description.trim() || undefined,
      startDate,
      endDate,
      totalBudget: budgetNum && !isNaN(budgetNum) ? budgetNum : undefined,
      currency,
      status,
    })

    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      result.error.errors.forEach((err) => {
        if (err.path[0]) {
          fieldErrors[err.path[0].toString()] = err.message
        }
      })
      setErrors(fieldErrors)
      return
    }

    setIsSubmitting(true)

    try {
      const newTrip = await createTrip(result.data)
      router.push(`/trips/${newTrip.id}/itinerary`)
    } catch (err: any) {
      setServerError(err.message || 'Failed to create trip. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Back to Trips link */}
      <Link
        href="/trips"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to My Trips</span>
      </Link>

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-primary-900 via-primary-800 to-indigo-900 text-white p-8 rounded-3xl shadow-sm space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-primary-200 text-xs font-semibold">
          <Plane className="h-3.5 w-3.5" />
          <span>New Travel Adventure</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Create a New Trip</h1>
        <p className="text-xs sm:text-sm text-primary-100/90 leading-relaxed">
          Set your destination dates and budget. Day-by-day itinerary slots will be generated automatically.
        </p>
      </div>

      {/* Create Trip Form */}
      <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
        {serverError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="space-y-4">
          <Input
            label="Trip Title *"
            placeholder="e.g. Summer Vacation in Tokyo"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
            required
          />

          <Textarea
            label="Trip Description / Notes"
            placeholder="What is the goal of this journey? Any specific dreams or milestones?"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={errors.description}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Date *"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              error={errors.startDate}
              required
            />

            <Input
              label="End Date *"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              error={errors.endDate}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Input
                label="Target Budget (Optional)"
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g. 2500.00"
                value={totalBudget}
                onChange={(e) => setTotalBudget(e.target.value)}
                error={errors.totalBudget}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Initial Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TripStatus)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="DRAFT">Draft (stays draft until planned)</option>
              <option value="PLANNED">Planned (auto-updates to Ongoing / Completed from dates)</option>
            </select>
            <p className="text-xs text-slate-500">
              Non-draft trips automatically reflect Planned, Ongoing, or Completed based on your start and end dates. You can cancel a trip manually anytime.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <Link href="/trips">
            <Button variant="secondary" type="button" disabled={isSubmitting}>
              Cancel
            </Button>
          </Link>
          <Button variant="primary" type="submit" isLoading={isSubmitting} className="font-bold">
            <Sparkles className="h-4 w-4 mr-1.5" />
            <span>Create Itinerary</span>
          </Button>
        </div>
      </form>
    </main>
  )
}
