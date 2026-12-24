'use client'

// ============================================================
// TripNotesPanel — persisted travel notes for a trip
// Backed by /api/trips/[tripId]/notes (+ /[noteId] for pin & delete)
// ============================================================

import React, { useState } from 'react'
import useSWR from 'swr'
import { Pin, PinOff, Plus, StickyNote, Trash2 } from 'lucide-react'
import { apiClient } from '@/lib/api/client'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import type { TripNote } from '@/types'


export function TripNotesPanel({ tripId }: { tripId: string }) {
  const url = `/api/trips/${tripId}/notes`
  const { data, error, isLoading, mutate } = useSWR(url, (u: string) =>
    apiClient<{ notes: TripNote[] }>(u)
  )

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [folder, setFolder] = useState('')
  const [isPinned, setIsPinned] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      await apiClient(url, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          folder: folder.trim() || undefined,
          isPinned,
        }),
      })
      setTitle('')
      setContent('')
      setFolder('')
      setIsPinned(false)
      await mutate()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save note')
    } finally {
      setIsSubmitting(false)
    }
  }

  const notes = data?.notes ?? []

  const handleTogglePin = async (note: TripNote) => {
    setSubmitError(null)
    try {
      await apiClient(`${url}/${note.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPinned: !note.isPinned }),
      })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to update note')
    } finally {
      await mutate()
    }
  }

  const handleDelete = async (note: TripNote) => {
    if (!window.confirm(`Delete note "${note.title}"?`)) return
    setSubmitError(null)
    try {
      await apiClient(`${url}/${note.id}`, { method: 'DELETE' })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to delete note')
    } finally {
      await mutate()
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-luxury space-y-4"
      >
        <h3 className="text-base font-semibold text-[#14243A]">New Note</h3>
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
        <Textarea label="Note" rows={5} value={content} onChange={(e) => setContent(e.target.value)} required />
        <Input
          label="Folder (optional)"
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          placeholder="General"
        />
        <label className="flex items-center gap-2 text-xs font-medium text-[#252A31]">
          <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} />
          Pin to top
        </label>
        {submitError && <p className="text-xs text-red-600">{submitError}</p>}
        <Button type="submit" isLoading={isSubmitting} className="w-full font-semibold">
          <Plus className="h-4 w-4" />
          Save Note
        </Button>
      </form>

      <div className="lg:col-span-7 space-y-3">
        {isLoading ? (
          <div className="py-12 text-center">
            <Spinner size="md" label="Loading notes..." />
          </div>
        ) : error ? (
          <ErrorState title="Could not load notes" description={error.message} retry={() => mutate()} />
        ) : notes.length === 0 ? (
          <EmptyState
            icon={<StickyNote className="h-6 w-6" />}
            title="No notes yet"
            description="Jot down ideas, addresses, and reminders for this trip."
          />
        ) : (
          notes.map((note) => (
            <div key={note.id} className="rounded-xl border border-[#EAE5DA] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#14243A] flex items-center gap-1.5">
                  {note.isPinned && <Pin className="h-3.5 w-3.5 text-[#C6A66B]" />}
                  {note.title}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#77808C]">
                    {note.folder}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTogglePin(note)}
                    aria-label={note.isPinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
                    className="p-1 text-[#77808C] hover:text-[#C6A66B]"
                  >
                    {note.isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(note)}
                    aria-label={`Delete ${note.title}`}
                    className="p-1 text-[#77808C] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-2 text-xs text-[#252A31] whitespace-pre-wrap">{note.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
