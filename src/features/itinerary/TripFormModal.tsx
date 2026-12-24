'use client'

// ============================================================
// TripFormModal — edit a trip's details (PATCH /api/trips/[tripId]).
// Shown to owners and editors only. Fields match updateTripSchema.
// Dates are shown but locked: itinerary days are generated from them and
// the API doesn't re-create days when they change.
// ============================================================

import React, { useEffect, useState } from 'react'
import { X, AlertCircle } from 'lucide-react'
import type { Trip, TripStatus } from '@/types'

export type TripFormInput = {
  title: string
  description: string | null
  coverImageUrl: string | null
  currency: string
  totalBudget: number | null
  status: TripStatus
}

interface TripFormModalProps {
  isOpen: boolean
  trip: Trip
  onClose: () => void
  /** Reject to show the server's error message inside the modal */
  onSubmit: (input: TripFormInput) => Promise<void>
}

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD']
const STATUSES: Array<{ value: TripStatus; label: string }> = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PLANNED', label: 'Planned' },
  { value: 'ONGOING', label: 'Ongoing' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const field =
  'w-full rounded-xl border border-[#EAE5DA] px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none'

export function TripFormModal({ isOpen, trip, onClose, onSubmit }: TripFormModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [coverImageUrl, setCoverImageUrl] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [totalBudget, setTotalBudget] = useState('')
  const [status, setStatus] = useState<TripStatus>('DRAFT')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setError(null)
    setTitle(trip.title)
    setDescription(trip.description ?? '')
    setCoverImageUrl(trip.coverImageUrl ?? '')
    setCurrency(trip.currency)
    setTotalBudget(trip.totalBudget ?? '')
    setStatus(trip.status)
  }, [isOpen, trip])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return setError('Trip title is required.')
    const budget = totalBudget.trim() ? Number(totalBudget) : null
    if (budget !== null && (!Number.isFinite(budget) || budget <= 0)) {
      return setError('Budget must be a positive number, or leave it empty.')
    }
    setError(null)
    setIsSaving(true)
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        coverImageUrl: coverImageUrl.trim() || null,
        currency,
        totalBudget: budget,
        status,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the trip.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14243A]/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trip-form-title"
    >
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-[#EAE5DA] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAE5DA]">
          <h2 id="trip-form-title" className="text-lg font-bold text-[#14243A]">
            Edit Trip Details
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#77808C] hover:text-[#252A31] hover:bg-[#F1EDE4]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {error && (
            <div role="alert" className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="trip-title" className="block text-xs font-semibold text-[#252A31] mb-1">Trip Title *</label>
            <input id="trip-title" type="text" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} className={field} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="trip-start" className="block text-xs font-semibold text-[#252A31] mb-1">Start Date</label>
              <input id="trip-start" type="date" value={trip.startDate} disabled className={`${field} bg-[#F8F6F1] text-[#77808C]`} />
            </div>
            <div>
              <label htmlFor="trip-end" className="block text-xs font-semibold text-[#252A31] mb-1">End Date</label>
              <input id="trip-end" type="date" value={trip.endDate} disabled className={`${field} bg-[#F8F6F1] text-[#77808C]`} />
            </div>
            <p className="sm:col-span-2 text-[11px] text-[#77808C]">
              Dates are locked: the itinerary days are generated from them. To change dates, create a new trip.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="trip-currency" className="block text-xs font-semibold text-[#252A31] mb-1">Currency</label>
              <select id="trip-currency" value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${field} bg-white`}>
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>{cur}</option>
                ))}
              </select>
              <p className="mt-1 text-[10px] text-[#77808C]">Locked once the trip has a budget or priced items.</p>
            </div>
            <div>
              <label htmlFor="trip-budget" className="block text-xs font-semibold text-[#252A31] mb-1">Total Budget</label>
              <input id="trip-budget" type="number" min="0" step="0.01" value={totalBudget} onChange={(e) => setTotalBudget(e.target.value)} placeholder="Optional" className={field} />
            </div>
            <div>
              <label htmlFor="trip-status" className="block text-xs font-semibold text-[#252A31] mb-1">Status</label>
              <select id="trip-status" value={status} onChange={(e) => setStatus(e.target.value as TripStatus)} className={`${field} bg-white`}>
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="trip-cover" className="block text-xs font-semibold text-[#252A31] mb-1">Cover Image URL (Optional)</label>
            <input id="trip-cover" type="url" value={coverImageUrl} onChange={(e) => setCoverImageUrl(e.target.value)} placeholder="https://images.unsplash.com/..." className={field} />
          </div>

          <div>
            <label htmlFor="trip-description" className="block text-xs font-semibold text-[#252A31] mb-1">Description (Optional)</label>
            <textarea id="trip-description" rows={3} value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} className={field} />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EAE5DA]">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold rounded-xl border border-[#EAE5DA] text-[#252A31] hover:bg-[#F8F6F1]">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} className="px-4 py-2 text-xs font-bold rounded-xl bg-[#14243A] text-white hover:bg-[#263F5B] shadow-sm disabled:opacity-60">
              {isSaving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
