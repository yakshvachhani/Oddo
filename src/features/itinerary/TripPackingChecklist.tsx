'use client'

// ============================================================
// TripPackingChecklist — connects PackingChecklist to
// /api/trips/[tripId]/packing. Items are persisted per trip;
// user-saved templates are a per-browser convenience (localStorage).
// ============================================================

import React, { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import type { TripPackingItem } from '@/types'
import type { PackingCategory, PackingList, PackingListTemplate } from '@/types/trip'
import { apiClient } from '@/lib/api/client'
import { Spinner } from '@/components/ui/Spinner'
import { PackingChecklist } from './PackingChecklist'
import { DEFAULT_PACKING_TEMPLATES, PACKING_CATEGORIES, createId } from './itineraryUtils'

const TEMPLATE_STORAGE_KEY = 'packing_templates_v1'

function loadSavedTemplates(): PackingListTemplate[] {
  try {
    const raw = localStorage.getItem(TEMPLATE_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function storeSavedTemplates(templates: PackingListTemplate[]) {
  try {
    localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(templates))
  } catch {
    // storage unavailable (private mode etc.) — templates just won't persist
  }
}

const toCategory = (value: string): PackingCategory =>
  (PACKING_CATEGORIES as string[]).includes(value) ? (value as PackingCategory) : 'OTHER'

export function TripPackingChecklist({ tripId, readOnly = false }: { tripId: string; readOnly?: boolean }) {
  const url = `/api/trips/${tripId}/packing`
  const { data, error, isLoading, mutate } = useSWR(url, (u: string) =>
    apiClient<{ items: TripPackingItem[] }>(u)
  )
  const [savedTemplates, setSavedTemplates] = useState<PackingListTemplate[]>([])
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => setSavedTemplates(loadSavedTemplates()), [])

  const items = useMemo(() => data?.items ?? [], [data])
  const packingList: PackingList = useMemo(
    () => ({
      updatedAt: new Date().toISOString(),
      items: items.map((i) => ({
        id: i.id,
        label: i.name,
        category: toCategory(i.category),
        quantity: i.quantity,
        packed: i.isPacked,
      })),
    }),
    [items]
  )

  const run = async (action: () => Promise<unknown>) => {
    setActionError(null)
    try {
      await action()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      await mutate()
    }
  }

  const addItems = (rows: Array<{ name: string; category: PackingCategory; quantity: number }>) =>
    run(() => apiClient(url, { method: 'POST', body: JSON.stringify({ items: rows }) }))

  const handleToggle = (itemId: string) => {
    const item = items.find((i) => i.id === itemId)
    if (!item) return
    // Optimistic toggle so the checkbox responds instantly
    mutate(
      (prev) =>
        prev && { items: prev.items.map((i) => (i.id === itemId ? { ...i, isPacked: !i.isPacked } : i)) },
      { revalidate: false }
    )
    run(() =>
      apiClient(`${url}/${itemId}`, { method: 'PATCH', body: JSON.stringify({ isPacked: !item.isPacked }) })
    )
  }

  const handleSaveTemplate = (name: string, description?: string) => {
    const next: PackingListTemplate[] = [
      ...savedTemplates,
      {
        id: createId('tpl'),
        name: name.trim(),
        description,
        createdAt: new Date().toISOString(),
        items: packingList.items.map(({ label, category, quantity }) => ({ label, category, quantity })),
      },
    ]
    setSavedTemplates(next)
    storeSavedTemplates(next)
  }

  const handleApplyTemplate = (templateId: string) => {
    const template = [...DEFAULT_PACKING_TEMPLATES, ...savedTemplates].find((t) => t.id === templateId)
    if (!template) return
    // Skip items already on the list (same name + category)
    const existing = new Set(items.map((i) => `${i.category}:${i.name.toLowerCase()}`))
    const rows = template.items
      .filter((t) => !existing.has(`${t.category}:${t.label.toLowerCase()}`))
      .map((t) => ({ name: t.label, category: t.category, quantity: t.quantity }))
    if (rows.length > 0) addItems(rows)
  }

  const handleDeleteTemplate = (templateId: string) => {
    if (DEFAULT_PACKING_TEMPLATES.some((t) => t.id === templateId)) return
    const next = savedTemplates.filter((t) => t.id !== templateId)
    setSavedTemplates(next)
    storeSavedTemplates(next)
  }

  if (isLoading) {
    return (
      <div className="py-10 text-center">
        <Spinner size="md" label="Loading packing list..." />
      </div>
    )
  }
  if (error) return <p className="text-sm text-red-600">{error.message}</p>

  return (
    <div className="space-y-3">
      {actionError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {actionError}
        </div>
      )}
      <PackingChecklist
        packingList={packingList}
        templates={[...DEFAULT_PACKING_TEMPLATES, ...savedTemplates]}
        onAddItem={(label, category, quantity) => addItems([{ name: label.trim(), category, quantity }])}
        onToggleItem={handleToggle}
        onRemoveItem={(itemId) => run(() => apiClient(`${url}/${itemId}`, { method: 'DELETE' }))}
        onSaveTemplate={handleSaveTemplate}
        onApplyTemplate={handleApplyTemplate}
        onDeleteTemplate={handleDeleteTemplate}
        readOnly={readOnly}
      />
    </div>
  )
}
