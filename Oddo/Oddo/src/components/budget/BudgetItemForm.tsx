'use client'

// ============================================================
// BudgetItemForm Component (Modal for Adding Standalone Expense)
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState } from 'react'
import { Plus, DollarSign, Check } from 'lucide-react'
import type { BudgetCategory, CreateBudgetItemRequest } from '@/types'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ALL_BUDGET_CATEGORIES } from '@/lib/utils/budget'

interface BudgetItemFormProps {
  isOpen: boolean
  onClose: () => void
  currency?: string
  onSave: (itemData: CreateBudgetItemRequest) => Promise<void>
}

export function BudgetItemForm({
  isOpen,
  onClose,
  currency = 'USD',
  onSave,
}: BudgetItemFormProps) {
  const [label, setLabel] = useState('')
  const [category, setCategory] = useState<BudgetCategory>('ACCOMMODATION')
  const [amount, setAmount] = useState('')
  const [isPaid, setIsPaid] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!label.trim()) {
      setError('Expense description is required')
      return
    }

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Amount must be a positive number greater than 0')
      return
    }

    setIsSubmitting(true)
    try {
      await onSave({
        label: label.trim(),
        category,
        amount: numAmount,
        currency,
        isPaid,
      })

      // Reset and close
      setLabel('')
      setCategory('ACCOMMODATION')
      setAmount('')
      setIsPaid(false)
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add expense'
      setError(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Standalone Expense"
      description="Record a trip expense such as flight tickets, hotel reservations, or insurance."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs bg-red-50 text-red-700 rounded-lg border border-red-200">
            {error}
          </div>
        )}

        {/* Label */}
        <Input
          label="Expense Description *"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. Return Flights, Grand Hotel Tokyo (4 nights), SIM Card..."
          required
        />

        {/* Category */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as BudgetCategory)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:ring-2 focus:ring-primary-500 focus:outline-none"
          >
            {ALL_BUDGET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat.charAt(0) + cat.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>

        {/* Amount */}
        <Input
          label={`Amount (${currency}) *`}
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          required
        />

        {/* Paid checkbox */}
        <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isPaid}
            onChange={(e) => setIsPaid(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
          />
          <span className="text-sm font-medium text-slate-700">
            This expense has already been paid / settled
          </span>
        </label>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button variant="secondary" type="button" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting} className="font-semibold">
            <Check className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </form>
    </Modal>
  )
}
