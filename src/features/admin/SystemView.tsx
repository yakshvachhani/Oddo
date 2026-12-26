'use client'

import * as React from 'react'
import { CheckCircle2, Database, HardDrive, Sparkles, XCircle, type LucideIcon } from 'lucide-react'
import { ErrorState } from '@/components/ui/ErrorState'
import { PageSpinner } from '@/components/ui/Spinner'
import type { AdminSystem } from '@/lib/admin/types'
import { CARD, HEAD_ROW, PageHeader, ROW, TABLE, count, useAdminData, utcDateTime } from './kit'

function YesNo({ ok, yes = 'Yes', no = 'No' }: { ok: boolean; yes?: string; no?: string }) {
  const Icon = ok ? CheckCircle2 : XCircle
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold ${ok ? 'text-sage-ink' : 'text-red-700'}`}>
      <Icon className="h-4 w-4" />{ok ? yes : no}
    </span>
  )
}

function Panel({ title, icon: Icon, rows }: { title: string; icon: LucideIcon; rows: Array<[string, React.ReactNode]> }) {
  return (
    <section className={`${CARD} p-4`}>
      <h2 className="flex items-center gap-2 text-xl font-semibold text-navy">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-subtle text-gold-ink"><Icon className="h-4 w-4" /></span>
        {title}
      </h2>
      <dl className="mt-3 divide-y divide-sand text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 py-2">
            <dt className="text-muted">{label}</dt>
            <dd className="text-right [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function SystemView() {
  const { data, error, mutate } = useAdminData<AdminSystem>('/api/admin/system')
  if (error) return <ErrorState title="Could not check the system" description={error.message} retry={() => void mutate()} />
  if (!data) return <PageSpinner label="Checking..." />
  const { database, ai, storage, rateLimitHits } = data

  return (
    <>
      <PageHeader title="System" description="Is everything set up? Keys are only checked, never shown." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Database" icon={Database} rows={[
          ['Connected', <YesNo key="db" ok={database.ok} />],
          ['Response time', `${count(database.responseMs)} ms`],
          ['Migrations applied', database.migrations ?? 'Unknown'],
          ['Latest', database.latestMigration ?? 'Unknown'],
          ...(database.failedMigrations ? [['Unfinished migrations', <YesNo key="f" ok={false} no={String(database.failedMigrations)} />] as [string, React.ReactNode]] : []),
        ]} />
        <Panel title="AI planner" icon={Sparkles} rows={[
          ['Key set up', <YesNo key="ai" ok={ai.configured} />],
          ['Without it', 'The built-in planner is used'],
        ]} />
        <Panel title="Photo storage" icon={HardDrive} rows={[
          ['Photo folder ready', <YesNo key="b" ok={storage.bucketReady} />],
          ['Server key set up', <YesNo key="k" ok={storage.serverKeyConfigured} />],
          ['Server key is for', 'Photos shared with members, live updates'],
        ]} />
      </div>

      <section className={`${CARD} p-4`}>
        <h2 className="text-xl font-semibold text-navy">Rate-limit hits</h2>
        <p className="text-xs text-muted">People who were asked to slow down in the last 24 hours. Older counts are not kept.</p>
        {rateLimitHits.length === 0 ? (
          <p className="py-6 text-sm text-muted">Nobody hit a limit.</p>
        ) : (
          <div className="sm:overflow-x-auto">
            <table className={TABLE}>
              <thead><tr className={HEAD_ROW}><th>User</th><th>Limit</th><th>Requests refused</th><th>From</th></tr></thead>
              <tbody>
                {rateLimitHits.map((h) => (
                  <tr key={h.key} className={ROW}>
                    <td data-title className="font-medium [overflow-wrap:anywhere]">{h.who}</td>
                    <td data-label="Limit">{h.limit} {h.limitName}</td>
                    <td data-label="Requests refused" className="tabular-nums">{count(h.blocked)}</td>
                    <td data-label="From">{utcDateTime(h.windowStart)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
