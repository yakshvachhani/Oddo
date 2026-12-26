'use client'

import { Badge } from '@/components/ui/Badge'
import type { AdminTripRow } from '@/lib/admin/types'
import type { TripStatus } from '@/types'
import { HEAD_ROW, ListCard, PageHeader, ROW, SearchBox, Select, TABLE, Toolbar, count, useAdminList, utcDate } from './kit'

const STATUS: Record<string, string> = { DRAFT: 'Draft', PLANNED: 'Planned', ONGOING: 'Ongoing', COMPLETED: 'Completed', CANCELLED: 'Cancelled' }

export function TripsView() {
  const list = useAdminList<AdminTripRow>('/api/admin/trips', { status: 'all', sort: 'newest' })
  return (
    <>
      <PageHeader title="Trips" description="Basic facts only. What people plan, book, spend and write stays private." />
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search title or owner" />
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <Select label="Status" value={list.filters.status} onChange={(v) => list.setFilter('status', v)}
            options={[['all', 'Any status'], ...Object.entries(STATUS)]} />
          <Select label="Sort" value={list.filters.sort} onChange={(v) => list.setFilter('sort', v)}
            options={[['newest', 'Newest'], ['start', 'Latest start'], ['title', 'Title']]} />
        </div>
      </Toolbar>
      <ListCard list={list} empty="No trips found">
        {(trips) => (
          <div className="sm:overflow-x-auto">
            <table className={TABLE}>
              <thead><tr className={HEAD_ROW}><th>Title</th><th>Owner</th><th>Dates</th><th>Status</th><th>Members</th></tr></thead>
              <tbody>
                {trips.map((t) => (
                  <tr key={t.id} className={ROW}>
                    <td data-title className="font-semibold text-navy [overflow-wrap:anywhere]">{t.title}</td>
                    <td data-label="Owner" className="[overflow-wrap:anywhere]">
                      <span>
                        <span className="block">{t.ownerName || 'No name'}</span>
                        <span className="block text-xs text-muted">{t.ownerEmail}</span>
                      </span>
                    </td>
                    <td data-label="Dates">{utcDate(t.startDate)} – {utcDate(t.endDate)}</td>
                    <td data-label="Status"><Badge tripStatus={t.status as TripStatus}>{STATUS[t.status] ?? t.status}</Badge></td>
                    <td data-label="Members" className="tabular-nums">{count(t.memberCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ListCard>
      <p className="text-xs text-muted">Members counts the owner and everyone who accepted an invite.</p>
    </>
  )
}
