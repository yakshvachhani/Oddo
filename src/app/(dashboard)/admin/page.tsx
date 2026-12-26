// ============================================================
// /admin — read-only overview for admins. Server component: the admin check
// runs here on every request (middleware only checks that you are logged in).
// ============================================================

import React from 'react'
import { requireAdminPage } from '@/lib/auth/admin'
import { getAdminStats } from '@/lib/admin/stats'
import { formatDateTime } from '@/lib/utils/date'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Admin · GlobeTrotter', robots: { index: false, follow: false } }

/** Same format as the rest of the app, but in UTC: drop the zone so it isn't shifted to the server's. */
const formatUtc = (iso: string) => formatDateTime(iso.slice(0, 16))

function Stat({ label, total, recent }: { label: string; total?: number; recent: number }) {
  return (
    <div className="rounded-xl border border-[#EAE5DA] bg-white p-4 shadow-luxury">
      <p className="text-sm font-semibold text-muted">{label}</p>
      {total !== undefined && <p className="mt-1 text-3xl font-serif font-semibold text-[#14243A]">{total.toLocaleString('en-US')}</p>}
      <p className={`${total === undefined ? 'mt-1 text-3xl font-serif font-semibold text-[#14243A]' : 'text-xs text-muted'}`}>
        {recent.toLocaleString('en-US')}
        {total === undefined ? '' : ' '}
        <span className={total === undefined ? 'ml-1 text-xs font-sans font-normal text-muted' : ''}>in the last 24h</span>
      </p>
    </div>
  )
}

export default async function AdminPage() {
  await requireAdminPage()
  const stats = await getAdminStats()

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#14243A]">Admin</h1>
        <p className="text-sm text-muted">Read-only. Generated {formatUtc(stats.generatedAt)} UTC.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Users" total={stats.totals.users} recent={stats.last24h.signups} />
        <Stat label="Trips" total={stats.totals.trips} recent={stats.last24h.trips} />
        <Stat label="Photo uploads" total={stats.totals.photoUploads} recent={stats.last24h.photoUploads} />
        <Stat label="AI requests" recent={stats.last24h.aiRequests} />
      </div>

      <section className="rounded-xl border border-[#EAE5DA] bg-white p-4 shadow-luxury">
        <h2 className="font-serif text-lg font-semibold text-[#14243A] mb-2">Recent signups</h2>
        {stats.recentSignups.length === 0 ? (
          <p className="text-sm text-muted">No users yet.</p>
        ) : (
          <table className="table-cards w-full text-xs">
            <thead>
              <tr className="text-left text-muted border-b border-[#EAE5DA]">
                <th className="py-1 pr-2">Name</th>
                <th className="py-1 pr-2">Email</th>
                <th className="py-1">Joined (UTC)</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentSignups.map((u) => (
                <tr key={u.id} className="border-b border-[#EAE5DA]">
                  <td data-title className="py-1 pr-2">{u.fullName ?? '—'}</td>
                  <td data-label="Email" className="py-1 pr-2">{u.email}</td>
                  <td data-label="Joined (UTC)" className="py-1">{formatUtc(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <ul className="text-xs text-muted list-disc pl-5">
        {stats.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </div>
  )
}
