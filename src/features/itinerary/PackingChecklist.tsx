'use client'

// ============================================================
// PackingChecklist — Categorized Packing Lists & Reusable Templates
// ============================================================

import React, { useState } from 'react'
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  BookmarkPlus,
  Layers,
} from 'lucide-react'
import type {
  PackingCategory,
  PackingList,
  PackingListTemplate,
} from '@/types/trip'
import {
  PACKING_CATEGORIES,
  PACKING_CATEGORY_LABELS,
  computePackingProgress,
} from './itineraryUtils'

interface PackingChecklistProps {
  packingList: PackingList
  templates: PackingListTemplate[]
  onAddItem: (label: string, category: PackingCategory, quantity: number) => void
  onToggleItem: (itemId: string) => void
  onRemoveItem: (itemId: string) => void
  onSaveTemplate: (name: string, description?: string) => void
  onApplyTemplate: (templateId: string) => void
  onDeleteTemplate: (templateId: string) => void
  /** Viewers: list is visible but can't be changed */
  readOnly?: boolean
}

export function PackingChecklist({
  packingList,
  templates,
  onAddItem,
  onToggleItem,
  onRemoveItem,
  onSaveTemplate,
  onApplyTemplate,
  onDeleteTemplate,
  readOnly = false,
}: PackingChecklistProps) {
  const [label, setLabel] = useState('')
  const [category, setCategory] = useState<PackingCategory>('CLOTHING')
  const [quantity, setQuantity] = useState('1')
  const [templateName, setTemplateName] = useState('')

  const progress = computePackingProgress(packingList.items)

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!label.trim()) return
    onAddItem(label, category, parseInt(quantity, 10) || 1)
    setLabel('')
    setQuantity('1')
  }

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!templateName.trim() || packingList.items.length === 0) return
    onSaveTemplate(templateName)
    setTemplateName('')
  }

  return (
    <div className="space-y-6">
      {/* Overall Progress Card */}
      <div className="rounded-2xl border border-[#EAE5DA] bg-white p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#14243A]">Packing Progress</h3>
            <p className="text-xs text-[#77808C]">
              {progress.packed} of {progress.total} items packed across categories
            </p>
          </div>
          <span className="text-2xl font-black text-[#14243A]">{progress.percent}%</span>
        </div>

        <div className="h-3 w-full rounded-full bg-[#F1EDE4] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      </div>

      {/* Add Item Form */}
      {!readOnly && (
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[#EAE5DA] bg-white p-4 flex flex-col sm:flex-row gap-2.5 shadow-xs"
      >
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Add packing item (e.g. Rain jacket, Power bank)..."
          className="flex-1 rounded-xl border border-[#EAE5DA] px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as PackingCategory)}
          className="rounded-xl border border-[#EAE5DA] bg-white px-3 py-2 text-sm"
        >
          {PACKING_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {PACKING_CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="1"
          max="99"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          aria-label="Quantity"
          className="w-20 rounded-xl border border-[#EAE5DA] px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-[#14243A] text-white text-xs font-bold hover:bg-[#263F5B] shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>
      )}

      {/* Categorized Checklists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PACKING_CATEGORIES.map((cat) => {
          const catItems = packingList.items.filter((i) => i.category === cat)
          const catStats = progress.byCategory[cat]

          return (
            <div
              key={cat}
              className="rounded-2xl border border-[#EAE5DA] bg-white p-4 shadow-xs space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <h4 className="font-bold text-[#14243A]">{PACKING_CATEGORY_LABELS[cat]}</h4>
                  <span className="text-xs font-semibold text-[#77808C]">
                    {catStats.packed}/{catStats.total} ({catStats.percent}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#F1EDE4] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#263F5B] transition-all"
                    style={{ width: `${catStats.percent}%` }}
                  />
                </div>
              </div>

              {catItems.length === 0 ? (
                <p className="text-xs text-[#77808C] italic py-2">No items in this category.</p>
              ) : (
                <ul className="space-y-1.5">
                  {catItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-[#F8F6F1]"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleItem(item.id)}
                        disabled={readOnly}
                        className="flex items-center gap-2 text-left flex-1 min-w-0"
                      >
                        {item.packed ? (
                          <CheckSquare className="h-4 w-4 text-[#6D7D6C] shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-[#77808C] shrink-0" />
                        )}
                        <span
                          className={`text-xs font-medium truncate ${
                            item.packed ? 'line-through text-[#77808C]' : 'text-[#252A31]'
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.quantity > 1 && (
                          <span className="text-[10px] font-bold bg-[#F1EDE4] text-[#77808C] px-1.5 py-0.5 rounded">
                            ×{item.quantity}
                          </span>
                        )}
                      </button>

                      {!readOnly && (<button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.label}`}
                        className="p-1 text-slate-300 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>

      {/* Reusable Templates Panel */}
      {!readOnly && (
      <div className="rounded-2xl border border-[#EAE5DA] bg-[#F8F6F1]/70 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-[#14243A] flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-[#14243A]" />
              Reusable Packing Templates
            </h4>
            <p className="text-xs text-[#77808C]">
              Save this trip&apos;s checklist as a template or load one into the active trip.
            </p>
          </div>

          <form onSubmit={handleSaveTemplate} className="flex gap-2">
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="Template name..."
              className="rounded-lg border border-[#EAE5DA] bg-white px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={!templateName.trim() || packingList.items.length === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#14243A] text-white text-xs font-semibold disabled:opacity-40"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Save
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-xl bg-white border border-[#EAE5DA] p-3 flex flex-col justify-between gap-2"
            >
              <div>
                <h5 className="text-xs font-bold text-[#14243A]">{tpl.name}</h5>
                <p className="text-[11px] text-[#77808C] mt-0.5">
                  {tpl.items.length} items{tpl.description ? ` · ${tpl.description}` : ''}
                </p>
              </div>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => onApplyTemplate(tpl.id)}
                  className="text-xs font-bold text-[#14243A] hover:underline"
                >
                  Apply to Trip
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTemplate(tpl.id)}
                  aria-label={`Delete template ${tpl.name}`}
                  className="p-1 text-slate-300 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}
    </div>
  )
}
