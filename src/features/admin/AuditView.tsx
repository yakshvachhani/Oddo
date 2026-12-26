'use client'

import { AUDIT_ACTIONS, type AdminAuditRow, type AuditAction } from '@/lib/admin/types'
import { HEAD_ROW, ListCard, PageHeader, ROW, SearchBox, Select, TABLE, Toolbar, useAdminList, utcDateTime } from './kit'

const FIELDS: Record<string, string> = {
  countryCode: 'country code', imageUrl: 'image', durationMinutes: 'duration', estimatedCost: 'cost', cityId: 'city', timezone: 'time zone',
}

function details(d: AdminAuditRow['details']) {
  if (!d) return null
  if (Array.isArray(d.changed)) return `Changed ${d.changed.map((f) => FIELDS[String(f)] ?? String(f)).join(', ')}`
  if (d.author) return `By ${String(d.author)}, rated ${String(d.rating)}/5`
  return null
}

export function AuditView() {
  const list = useAdminList<AdminAuditRow>('/api/admin/audit', { action: '' })
  return (
    <>
      <PageHeader title="Audit log" description="Every admin action: who, what and when. Entries can't be changed or removed here." />
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search admin or target" />
        <Select label="Action" value={list.filters.action} onChange={(v) => list.setFilter('action', v)}
          options={[['', 'Any action'], ...Object.entries(AUDIT_ACTIONS)]} />
      </Toolbar>
      <ListCard list={list} empty="No actions found">
        {(rows) => (
          <div className="sm:overflow-x-auto">
            <table className={TABLE}>
              <thead><tr className={HEAD_ROW}><th>What</th><th>Who</th><th>When</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={ROW}>
                    <td data-title className="[overflow-wrap:anywhere]">
                      <span className="block font-semibold text-navy">{AUDIT_ACTIONS[r.action as AuditAction] ?? r.action}</span>
                      <span className="block">{r.targetLabel}</span>
                      {details(r.details) && <span className="block text-xs text-muted">{details(r.details)}</span>}
                    </td>
                    <td data-label="Who" className="[overflow-wrap:anywhere]">{r.actorEmail}</td>
                    <td data-label="When" className="sm:whitespace-nowrap">{utcDateTime(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ListCard>
    </>
  )
}
