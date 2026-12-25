'use client'

import React from 'react'
import { AlertTriangle } from 'lucide-react'

interface EditConflictNoticeProps {
  /** The server's message (already says the user's text is kept) */
  message: string
  busy?: boolean
  /** Save again, replacing the other person's version */
  onOverwrite: () => void
  /** Give up on mine and look at theirs (closes the form) */
  onDiscard: () => void
}

/**
 * Shown inside an edit form when a save was refused because someone else
 * changed the record first. The form (and the user's text) stays as it is.
 */
export function EditConflictNotice({ message, busy = false, onOverwrite, onDiscard }: EditConflictNoticeProps) {
  return (
    <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-2">
      <p className="flex items-start gap-2 font-semibold">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onOverwrite}
          className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700 disabled:opacity-60"
        >
          Overwrite with mine
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onDiscard}
          className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
        >
          Discard mine and see theirs
        </button>
      </div>
    </div>
  )
}
