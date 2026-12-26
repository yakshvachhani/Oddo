'use client'

import { ShieldCheck, ShieldMinus, UserCheck, UserX } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import type { AdminUserRow } from '@/lib/admin/types'
import {
  HEAD_ROW, ListCard, PageHeader, ROW, SearchBox, Select, TABLE, Toolbar, count, send, useAdminList, useConfirm, utcDate,
} from './kit'

export function UsersView() {
  const list = useAdminList<AdminUserRow>('/api/admin/users', { filter: 'all', sort: 'newest' })
  const { ask, dialog, notice } = useConfirm(() => list.mutate())

  const act = (u: AdminUserRow, action: 'suspend' | 'restore' | 'make-admin' | 'remove-admin') => {
    const name = u.fullName ? `${u.fullName} (${u.email})` : u.email
    const text = {
      suspend: {
        title: 'Suspend this user?', confirmLabel: 'Suspend', danger: true, done: `${u.email} is suspended.`,
        message: `${name} will lose access on their next request. Their trips are kept, and people they travel with can still open them, but their public share links stop working. You can restore them at any time.`,
      },
      restore: {
        title: 'Restore this user?', confirmLabel: 'Restore', done: `${u.email} is restored.`,
        message: `${name} will be able to use GlobeTrotter again, and their share links will work again.`,
      },
      'make-admin': {
        title: 'Make this user an admin?', confirmLabel: 'Make admin', done: `${u.email} is now an admin.`,
        message: `${name} will be able to do everything you can here, including suspending users and removing your admin access.`,
      },
      'remove-admin': {
        title: 'Remove admin access?', confirmLabel: 'Remove admin', danger: true, done: `${u.email} is no longer an admin.`,
        message: `${name} will lose access to the admin panel on their next request. Their own account and trips are not affected.`,
      },
    }[action]
    ask({ ...text, run: () => send(`/api/admin/users/${u.id}`, 'PATCH', { action }) })
  }

  return (
    <>
      <PageHeader title="Users" description="Find people, suspend or restore them, and choose who is an admin." />
      {notice}
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search name or email" />
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <Select label="Filter" value={list.filters.filter} onChange={(v) => list.setFilter('filter', v)}
            options={[['all', 'Everyone'], ['active', 'Active'], ['suspended', 'Suspended'], ['admins', 'Admins']]} />
          <Select label="Sort" value={list.filters.sort} onChange={(v) => list.setFilter('sort', v)}
            options={[['newest', 'Newest'], ['oldest', 'Oldest'], ['name', 'Name'], ['trips', 'Most trips']]} />
        </div>
      </Toolbar>
      <ListCard list={list} empty="No users found">
        {(users) => (
          <div className="sm:overflow-x-auto">
            <table className={TABLE}>
              <thead>
                <tr className={HEAD_ROW}><th>User</th><th>Status</th><th>Joined</th><th>Trips</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className={ROW}>
                    <td data-title className="[overflow-wrap:anywhere]">
                      <span className="block font-semibold text-navy">{u.fullName || 'No name'}{u.isMe && <span className="font-normal text-muted"> (you)</span>}</span>
                      <span className="block text-xs text-muted">{u.email}</span>
                    </td>
                    <td data-label="Status">
                      <span className="flex flex-wrap justify-end gap-1 sm:justify-start">
                        {u.suspendedAt ? <Badge variant="danger">Suspended</Badge> : <Badge variant="success">Active</Badge>}
                        {u.isAdmin && <Badge variant="warning"><ShieldCheck className="h-3 w-3" />Admin</Badge>}
                      </span>
                    </td>
                    <td data-label="Joined" className="whitespace-nowrap">{utcDate(u.createdAt)}</td>
                    <td data-label="Trips" className="tabular-nums">{count(u.tripCount)}</td>
                    <td className="max-sm:!block max-sm:pt-2">
                      {u.isMe ? (
                        <span className="text-xs text-muted">You can&apos;t suspend or demote yourself.</span>
                      ) : (
                        <span className="flex gap-2 max-sm:[&>*]:flex-1">
                          {u.suspendedAt ? (
                            <Button size="sm" variant="secondary" onClick={() => act(u, 'restore')}><UserCheck className="h-4 w-4" />Restore</Button>
                          ) : (
                            <Button size="sm" variant="secondary" className="text-red-700" onClick={() => act(u, 'suspend')}><UserX className="h-4 w-4" />Suspend</Button>
                          )}
                          {u.isAdmin ? (
                            <Button size="sm" variant="secondary" onClick={() => act(u, 'remove-admin')}><ShieldMinus className="h-4 w-4" />Remove admin</Button>
                          ) : !u.suspendedAt && (
                            <Button size="sm" variant="secondary" onClick={() => act(u, 'make-admin')}><ShieldCheck className="h-4 w-4" />Make admin</Button>
                          )}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ListCard>
      {dialog}
    </>
  )
}
