'use client'

// ============================================================
// ImportPlacesPanel — turn a pasted link or a list of place names into
// itinerary items. Everything happens in the browser: extractPlaceCandidates
// only reads the text you paste (a link is never opened or fetched), so a
// title taken from a link is a guess you can edit before adding.
// ============================================================

import React, { useState } from 'react'
import { Link2 } from 'lucide-react'
import type { ItineraryDay, CreateItineraryItemRequest } from '@/types'
import { extractPlaceCandidates, type ExtractedPlaceCandidate } from '@/lib/utils/urlImport'

interface ImportPlacesPanelProps {
  days: ItineraryDay[]
  addItem: (dayId: string, data: CreateItineraryItemRequest) => Promise<unknown>
}

interface Row extends ExtractedPlaceCandidate {
  key: number
  selected: boolean
}

const SOURCE_LABEL: Record<ExtractedPlaceCandidate['sourceType'], string> = {
  tiktok: 'TikTok link',
  instagram: 'Instagram link',
  youtube: 'YouTube link',
  blog: 'Web link',
  text: 'Typed',
}

export function ImportPlacesPanel({ days, addItem }: ImportPlacesPanelProps) {
  const [input, setInput] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [dayId, setDayId] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const find = () => {
    setMessage(null)
    const found = extractPlaceCandidates(input)
    setRows(found.map((c, i) => ({ ...c, key: i, selected: true })))
    if (found.length === 0) setMessage({ kind: 'error', text: 'Nothing to import. Paste a link or type place names, one per line.' })
  }

  const targetDay = dayId || days[0]?.id || ''
  const chosen = rows.filter((r) => r.selected && r.title.trim())

  const add = async () => {
    if (!targetDay || chosen.length === 0) return
    setBusy(true)
    setMessage(null)
    let added = 0
    try {
      for (const r of chosen) {
        await addItem(targetDay, {
          title: r.title.trim().slice(0, 200),
          category: 'OTHER',
          ...(r.sourceUrl ? { notes: `Imported from ${r.sourceUrl}`.slice(0, 500) } : {}),
        })
        added++
      }
      setRows([])
      setInput('')
      setMessage({ kind: 'ok', text: `Added ${added} place${added === 1 ? '' : 's'}.` })
    } catch (err) {
      setMessage({
        kind: 'error',
        text: `${added > 0 ? `Added ${added}, then stopped: ` : ''}${err instanceof Error ? err.message : 'Could not add the places.'}`,
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-xl border border-[#EAE5DA] bg-white p-4 shadow-luxury space-y-3" aria-label="Import places">
      <div className="flex items-center gap-2">
        <Link2 className="h-4 w-4 text-[#C6A66B]" />
        <h2 className="text-sm font-bold text-[#14243A]">Import places</h2>
      </div>
      <p className="text-[11px] text-[#77808C]">
        Paste one link (TikTok, Instagram, YouTube or a blog) or a list of place names. Links are not opened: the name is guessed from the
        address, so check it before adding.
      </p>
      <textarea
        aria-label="Link or place names"
        rows={3}
        value={input}
        maxLength={2000}
        onChange={(e) => setInput(e.target.value)}
        placeholder={'https://www.tiktok.com/@user/video/…\nor: Eiffel Tower, Louvre, Montmartre'}
        className="w-full rounded-xl border border-[#EAE5DA] px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
      />
      <button
        type="button"
        onClick={find}
        disabled={!input.trim()}
        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#EAE5DA] text-[#14243A] hover:bg-[#F8F6F1] disabled:opacity-50"
      >
        Find places
      </button>

      {rows.length > 0 && (
        <div className="space-y-2">
          <ul className="space-y-1.5">
            {rows.map((r) => (
              <li key={r.key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  aria-label={`Include ${r.title}`}
                  checked={r.selected}
                  onChange={(e) => setRows((cur) => cur.map((x) => (x.key === r.key ? { ...x, selected: e.target.checked } : x)))}
                />
                <input
                  type="text"
                  aria-label="Place name"
                  value={r.title}
                  maxLength={200}
                  onChange={(e) => setRows((cur) => cur.map((x) => (x.key === r.key ? { ...x, title: e.target.value } : x)))}
                  className="flex-1 rounded-lg border border-[#EAE5DA] px-2 py-1 text-xs"
                />
                <span className="text-[10px] text-[#77808C] shrink-0">{SOURCE_LABEL[r.sourceType]}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="import-day" className="text-xs font-semibold text-[#252A31]">Add to</label>
            <select
              id="import-day"
              value={targetDay}
              onChange={(e) => setDayId(e.target.value)}
              className="rounded-lg border border-[#EAE5DA] bg-white px-2 py-1 text-xs"
            >
              {days.map((d) => (
                <option key={d.id} value={d.id}>Day {d.dayNumber}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={add}
              disabled={busy || chosen.length === 0 || !targetDay}
              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[#14243A] text-white hover:bg-[#263F5B] disabled:opacity-50"
            >
              {busy ? 'Adding…' : `Add ${chosen.length} to itinerary`}
            </button>
          </div>
        </div>
      )}

      {message && (
        <p role={message.kind === 'error' ? 'alert' : 'status'} className={`text-xs ${message.kind === 'error' ? 'text-red-700' : 'text-[#4D5D4C]'}`}>
          {message.text}
        </p>
      )}
    </section>
  )
}
