'use client'

// Pieces shared by every admin list: data loading, header, filters, pager and
// the confirmation that every admin action goes through.

import * as React from 'react'
import useSWR from 'swr'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Modal, ModalActions } from '@/components/ui/Modal'
import { PageSpinner } from '@/components/ui/Spinner'
import { apiClient } from '@/lib/api/client'
import { formatDateTime, formatDisplayDate } from '@/lib/utils/date'
import type { AdminPageOf } from '@/lib/admin/types'

/** Times are shown in UTC, and labelled so. */
export const utcDateTime = (iso: string) => `${formatDateTime(iso.slice(0, 16))} UTC`
export const utcDate = (iso: string) => formatDisplayDate(iso.slice(0, 10))
export const count = (n: number) => n.toLocaleString('en-US')
export const plural = (n: number, one: string, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`

export const CARD = 'rounded-xl border border-sand bg-white shadow-luxury'

export function useAdminData<T>(url: string) {
  return useSWR<T, Error>(url, (u: string) => apiClient<T>(u), { keepPreviousData: true })
}

/** Search text (sent after a short pause), filters and page number for one list. Changing a filter goes back to page 1. */
export function useAdminList<T>(endpoint: string, initial: Record<string, string>) {
  const [filters, setFilters] = React.useState(initial)
  const [search, setSearch] = React.useState('')
  const [q, setQ] = React.useState('')
  const [page, setPage] = React.useState(1)

  React.useEffect(() => {
    if (search.trim() === q) return
    const timer = setTimeout(() => {
      setQ(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search, q])

  const params = new URLSearchParams({ ...filters, q, page: String(page) })
  for (const [k, v] of [...params]) if (!v) params.delete(k)
  const swr = useAdminData<AdminPageOf<T>>(`${endpoint}?${params}`)

  // The last row of the last page was deleted: step back instead of showing an empty page
  const pageCount = swr.data?.pageCount
  if (!swr.isLoading && pageCount && page > pageCount) setPage(pageCount)

  return {
    ...swr, search, setSearch, page, setPage, filters,
    setFilter: (name: string, value: string) => {
      setFilters((f) => ({ ...f, [name]: value }))
      setPage(1)
    },
  }
}

export function PageHeader({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-navy">{title}</h1>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      {action}
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative min-w-0 flex-1 sm:min-w-[14rem]">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={100}
        aria-label={placeholder}
        placeholder={placeholder}
        className="h-11 w-full rounded-lg border border-sand bg-white pl-9 pr-3 text-sm focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/25"
      />
    </div>
  )
}

export type Option = readonly [value: string, label: string]

export function Select({ label, value, onChange, options, className = '' }: {
  label: string; value: string; onChange: (v: string) => void; options: readonly Option[]; className?: string
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`h-11 min-w-0 rounded-lg border border-sand bg-white px-3 text-sm focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/25 ${className}`}
    >
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  )
}

/** Search on top, filters side by side below it on phones. */
export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className={`${CARD} flex flex-col gap-3 p-3 sm:flex-row sm:flex-wrap sm:items-center`}>{children}</div>
}

export function Pager({ page, pageCount, total, onPage }: { page: number; pageCount: number; total: number; onPage: (p: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-sand px-4 py-3">
      <p className="text-xs text-muted" aria-live="polite">
        {count(total)} total · page {page} of {pageCount}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button variant="secondary" size="icon" aria-label="Next page" disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

interface ListState<T> {
  data?: AdminPageOf<T>
  error?: Error
  isLoading: boolean
  isValidating: boolean
  mutate: () => Promise<unknown>
  page: number
  setPage: (p: number) => void
}

/** Loading, error, empty and loaded states around a list's own markup. */
export function ListCard<T>({ list, empty, children }: { list: ListState<T>; empty: string; children: (items: T[]) => React.ReactNode }) {
  const { data, error, isLoading, isValidating, mutate, page, setPage } = list
  return (
    <section className={CARD}>
      {error ? (
        <ErrorState title="Could not load this list" description={error.message} retry={() => void mutate()} />
      ) : !data ? (
        isLoading ? <PageSpinner /> : null
      ) : data.items.length === 0 ? (
        <EmptyState title={empty} description="Try a different search or filter." />
      ) : (
        <>
          <div className={`px-4 transition-opacity ${isValidating && isLoading ? 'opacity-60' : ''}`}>{children(data.items)}</div>
          <Pager page={page} pageCount={data.pageCount} total={data.total} onPage={setPage} />
        </>
      )}
    </section>
  )
}

export const TABLE = 'table-cards w-full text-sm [&_td]:py-3 [&_td]:pr-4 [&_th]:py-3 [&_th]:pr-4 [&_th]:font-semibold'
export const HEAD_ROW = 'border-b border-sand text-left text-xs text-muted'
export const ROW = 'border-b border-sand last:border-0'

// ─── Confirmation ────────────────────────────────────────────

export interface Confirmation {
  title: string
  message: React.ReactNode
  confirmLabel: string
  danger?: boolean
  /** Shown after it worked */
  done: string
  run: () => Promise<unknown>
}

/**
 * const { ask, dialog, notice } = useConfirm(refresh)
 * Render `dialog` and `notice`; call ask({...}) from a button. Nothing is sent
 * until the admin confirms, and a refusal from the server is shown in the dialog.
 */
export function useConfirm(onDone: () => unknown) {
  const [pending, setPending] = React.useState<Confirmation | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [done, setDone] = React.useState<string | null>(null)

  const close = React.useCallback(() => {
    setPending(null)
    setError(null)
  }, [])

  const confirm = async () => {
    if (!pending) return
    setBusy(true)
    setError(null)
    try {
      await pending.run()
      await onDone() // refresh the list first, so the message never contradicts the row behind it
      setDone(pending.done)
      close()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That did not work. Please try again.')
      void onDone() // someone else may have changed it
    } finally {
      setBusy(false)
    }
  }

  return {
    ask: (c: Confirmation) => {
      setDone(null)
      setError(null)
      setPending(c)
    },
    announce: setDone,
    notice: (
      <div role="status" className="empty:hidden !mt-3">
        {done && <p className="rounded-lg border border-sage/40 bg-sage-subtle px-4 py-3 text-sm text-sage-ink">{done}</p>}
      </div>
    ),
    dialog: (
      <Modal isOpen={pending !== null} onClose={busy ? () => {} : close} title={pending?.title}>
        <div className="space-y-4">
          <div className="text-sm text-ink">{pending?.message}</div>
          <p className="text-xs text-muted">This will be recorded in the audit log.</p>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
          <ModalActions>
            <Button variant="secondary" onClick={close} disabled={busy} autoFocus>Cancel</Button>
            <Button variant={pending?.danger ? 'danger' : 'primary'} onClick={() => void confirm()} isLoading={busy}>
              {pending?.confirmLabel}
            </Button>
          </ModalActions>
        </div>
      </Modal>
    ),
  }
}

export const send = (url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown) =>
  apiClient<unknown>(url, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
