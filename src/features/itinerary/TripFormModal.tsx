'use client'

// ============================================================
// TripFormModal — edit a trip's details (PATCH /api/trips/[tripId]).
// Shown to owners and editors only. Fields match updateTripSchema.
// Changing dates adds/removes itinerary days on the server in one
// transaction. Removing days that hold activities needs a confirmation.
// ============================================================

import React, { useEffect, useRef, useState } from 'react'
import { X, AlertCircle } from 'lucide-react'
import type { Trip, TripStatus } from '@/types'
import { ApiClientError } from '@/lib/api/client'
import { EditConflictNotice } from '@/components/ui/EditConflictNotice'
import { isEditConflict } from '@/lib/api/conflict'
import { Button } from '@/components/ui/Button'
import { Modal, ModalActions } from '@/components/ui/Modal'

export type TripFormInput = {
  title: string
  description: string | null
  coverImageUrl: string | null
  currency: string
  totalBudget: number | null
  /** Only sent when changed, so a status that follows the dates keeps following them */
  status?: TripStatus
  /** Only sent when changed */
  startDate?: string
  endDate?: string
  /** Set after the user confirmed removing days that hold activities */
  confirmRemoveDays?: boolean
  /** The trip's updated_at when the form opened; left out when the user chose "Overwrite with mine" */
  ifUpdatedAt?: string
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
  { value: 'PLANNED', label: 'Planned / Ongoing (follows the dates)' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

/** "Ongoing" is not a choice of its own: it follows from the dates. */
const formStatus = (status: TripStatus): TripStatus => (status === 'ONGOING' ? 'PLANNED' : status)

const field =
  'w-full rounded-xl border border-[#EAE5DA] px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none'

export function TripFormModal({ isOpen, trip, onClose, onSubmit }: TripFormModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [coverImageUrl, setCoverImageUrl] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [totalBudget, setTotalBudget] = useState('')
  const [status, setStatus] = useState<TripStatus>('DRAFT')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [conflict, setConflict] = useState<string | null>(null)
  // The fields are filled in only when the form opens. A background refresh (someone else
  // saving) must never replace what the user is typing, and the version we send is the one
  // the form was opened on.
  const [base, setBase] = useState({ startDate: trip.startDate, endDate: trip.endDate, updatedAt: trip.updatedAt, status: formStatus(trip.status) })
  const [wasOpen, setWasOpen] = useState(false)

  if (isOpen && !wasOpen) {
    setWasOpen(true)
    setError(null)
    setConfirmMessage(null)
    setConflict(null)
    setBase({ startDate: trip.startDate, endDate: trip.endDate, updatedAt: trip.updatedAt, status: formStatus(trip.status) })
    setStartDate(trip.startDate)
    setEndDate(trip.endDate)
    setTitle(trip.title)
    setDescription(trip.description ?? '')
    setCoverImageUrl(trip.coverImageUrl ?? '')
    setCurrency(trip.currency)
    setTotalBudget(trip.totalBudget ?? '')
    setStatus(formStatus(trip.status))
  } else if (!isOpen && wasOpen) {
    setWasOpen(false)
  }

  if (!isOpen) return null

  const datesChanged = startDate !== base.startDate || endDate !== base.endDate

  /** overwrite = "Overwrite with mine" after a conflict: no version check */
  const handleSubmit = async (e: React.FormEvent | null, confirmRemoveDays = false, overwrite = false) => {
    e?.preventDefault()
    if (!startDate || !endDate || endDate <= startDate) return setError('End date must be after the start date.')
    if (!title.trim()) return setError('Trip title is required.')
    const budget = totalBudget.trim() ? Number(totalBudget) : null
    if (budget !== null && (!Number.isFinite(budget) || budget <= 0)) {
      return setError('Budget must be a positive number, or leave it empty.')
    }
    setError(null)
    setConfirmMessage(null)
    setConflict(null)
    setIsSaving(true)
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        coverImageUrl: coverImageUrl.trim() || null,
        currency,
        totalBudget: budget,
        ...(status !== base.status ? { status } : {}),
        ...(datesChanged ? { startDate, endDate } : {}),
        ...(confirmRemoveDays ? { confirmRemoveDays: true } : {}),
        ...(!overwrite && base.updatedAt ? { ifUpdatedAt: base.updatedAt } : {}),
      })
      onClose()
    } catch (err) {
      if (isEditConflict(err)) {
        setConflict(err.message) // everything typed stays in the form
        return
      }
      if (err instanceof ApiClientError && err.code === 'CONFIRM_REMOVE_DAYS') {
        setConfirmMessage(err.message)
        return
      }
      setError(err instanceof Error ? err.message : 'Could not save the trip.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal isOpen onClose={onClose} title="Edit Trip Details" size="xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {conflict && (
            <EditConflictNotice
              message={conflict}
              busy={isSaving}
              onOverwrite={() => void handleSubmit(null, false, true)}
              onDiscard={onClose}
            />
          )}

          {confirmMessage && (
            <div role="alert" className="text-xs text-amber-900 bg-amber-50 border border-amber-300 rounded-xl px-3 py-2 space-y-2">
              <p className="font-semibold">{confirmMessage}</p>
              <p>This cannot be undone.</p>
              <button
                type="button"
                disabled={isSaving}
                onClick={(e) => handleSubmit(e as unknown as React.FormEvent, true)}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700 disabled:opacity-75"
              >
                Remove those days and save
              </button>
            </div>
          )}

          <div>
            <label htmlFor="trip-title" className="block text-xs font-semibold text-[#252A31] mb-1">Trip Title *</label>
            <input id="trip-title" type="text" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} className={field} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="trip-start" className="block text-xs font-semibold text-[#252A31] mb-1">Start Date</label>
              <input id="trip-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={field} />
            </div>
            <div>
              <label htmlFor="trip-end" className="block text-xs font-semibold text-[#252A31] mb-1">End Date</label>
              <input id="trip-end" type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} className={field} />
            </div>
            <p className="sm:col-span-2 text-sm text-muted">
              Day numbers stay the same: moving the start shifts every day, a longer trip adds empty days at the end, and a shorter one removes the last days.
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
              <p className="mt-1 text-sm text-muted">Locked once the trip has a budget or priced items.</p>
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

          <ModalActions>
            <Button variant="secondary" type="button" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Save Changes
            </Button>
          </ModalActions>
        </form>
    </Modal>
  )
}
