'use client'

import * as React from 'react'
import { Building2, Compass, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ScrollTabs } from '@/components/ui/ScrollTabs'
import type { AdminActivityRow, AdminCityRow } from '@/lib/admin/types'
import { ACTIVITY_CATEGORIES } from '@/lib/validation/admin.schema'
import { ActivityForm, CityForm, categoryLabel } from './PlaceForms'
import {
  HEAD_ROW, ListCard, PageHeader, ROW, SearchBox, Select, TABLE, Toolbar, plural, send, useAdminData, useAdminList, useConfirm, type Confirmation,
} from './kit'

const VISIBILITY = [['all', 'All'], ['visible', 'Visible'], ['hidden', 'Hidden']] as const
const SORT = [['name', 'Name'], ['newest', 'Newest']] as const

export function PlacesView() {
  const [tab, setTab] = React.useState('cities')
  return (
    <>
      <PageHeader title="Cities & activities" description="What people see on the Discover page. Anything used in a trip can be hidden, but not deleted." />
      <ScrollTabs
        label="Cities or activities"
        activeKey={tab}
        onSelect={setTab}
        tabs={[{ key: 'cities', label: 'Cities', icon: Building2 }, { key: 'activities', label: 'Activities', icon: Compass }]}
      />
      {tab === 'cities' ? <Cities /> : <Activities />}
    </>
  )
}

/** Edit, Hide or Show, and Delete when nothing uses the row. */
function RowActions({ name, kind, url, hidden, inUse, onEdit, ask }: {
  name: string; kind: 'city' | 'activity'; url: string; hidden: boolean; inUse: boolean; onEdit: () => void; ask: (c: Confirmation) => void
}) {
  return (
    <span className="flex gap-2 max-sm:[&>*]:flex-1">
      <Button size="sm" variant="secondary" onClick={onEdit} aria-label={`Edit ${name}`}><Pencil className="h-4 w-4" />Edit</Button>
      {hidden ? (
        <Button size="sm" variant="secondary" aria-label={`Show ${name}`} onClick={() => ask({
          title: `Show ${name} again?`, confirmLabel: 'Show', done: `${name} is visible again.`,
          message: `It will appear on the Discover page again.`,
          run: () => send(url, 'PATCH', { hidden: false }),
        })}><Eye className="h-4 w-4" />Show</Button>
      ) : (
        <Button size="sm" variant="secondary" aria-label={`Hide ${name}`} onClick={() => ask({
          title: `Hide ${name}?`, confirmLabel: 'Hide', done: `${name} is hidden.`,
          message: `It will disappear from Discover and can't be added to trips. ${kind === 'city' ? 'Its activities and any saved copies disappear too. ' : ''}Trips that already use it don't change.`,
          run: () => send(url, 'PATCH', { hidden: true }),
        })}><EyeOff className="h-4 w-4" />Hide</Button>
      )}
      {!inUse && (
        <Button size="sm" variant="secondary" className="text-red-700" aria-label={`Delete ${name}`} onClick={() => ask({
          title: `Delete ${name}?`, confirmLabel: 'Delete for good', danger: true, done: `${name} was deleted.`,
          message: `Nothing uses it, so it can be deleted. This can't be undone.`,
          run: () => send(url, 'DELETE'),
        })}><Trash2 className="h-4 w-4" />Delete</Button>
      )}
    </span>
  )
}

function Cities() {
  const list = useAdminList<AdminCityRow>('/api/admin/cities', { visibility: 'all', sort: 'name' })
  const { ask, announce, dialog, notice } = useConfirm(() => list.mutate())
  const [form, setForm] = React.useState<AdminCityRow | 'new' | null>(null)

  return (
    <>
      {notice}
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search city or country" />
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <Select label="Show" value={list.filters.visibility} onChange={(v) => list.setFilter('visibility', v)} options={VISIBILITY} />
          <Select label="Sort" value={list.filters.sort} onChange={(v) => list.setFilter('sort', v)} options={SORT} />
        </div>
        <Button variant="accent" className="h-11" onClick={() => setForm('new')}><Plus className="h-4 w-4" />Add city</Button>
      </Toolbar>
      <ListCard list={list} empty="No cities found">
        {(cities) => (
          <div className="sm:overflow-x-auto">
            <table className={TABLE}>
              <thead><tr className={HEAD_ROW}><th>City</th><th>Activities</th><th>Used by</th><th>Actions</th></tr></thead>
              <tbody>
                {cities.map((c) => (
                  <tr key={c.id} className={ROW}>
                    <td data-title>
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-navy">{c.name}</span>
                        <span className="text-muted">{c.country}</span>
                        {c.hiddenAt && <Badge variant="danger"><EyeOff className="h-3 w-3" />Hidden</Badge>}
                      </span>
                    </td>
                    <td data-label="Activities" className="tabular-nums">{c.activityCount}</td>
                    <td data-label="Used by">{plural(c.tripCount, 'trip')}, {plural(c.savedCount, 'saved list')}</td>
                    <td className="max-sm:!block max-sm:pt-2">
                      <RowActions name={c.name} kind="city" url={`/api/admin/cities/${c.id}`} hidden={Boolean(c.hiddenAt)}
                        inUse={c.tripCount + c.savedCount + c.activityCount > 0} onEdit={() => setForm(c)} ask={ask} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ListCard>
      {form && (
        <CityForm
          city={form === 'new' ? null : form}
          onClose={() => setForm(null)}
          onSaved={(message) => { setForm(null); announce(message); void list.mutate() }}
        />
      )}
      {dialog}
    </>
  )
}

function Activities() {
  const list = useAdminList<AdminActivityRow>('/api/admin/activities', { visibility: 'all', category: '', cityId: '', sort: 'name' })
  const { data: cities = [] } = useAdminData<Array<{ id: string; name: string; country: string }>>('/api/admin/cities?view=options')
  const { ask, announce, dialog, notice } = useConfirm(() => list.mutate())
  const [form, setForm] = React.useState<AdminActivityRow | 'new' | null>(null)

  return (
    <>
      {notice}
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search activity or city" />
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
          <Select label="City" value={list.filters.cityId} onChange={(v) => list.setFilter('cityId', v)} className="sm:w-40"
            options={[['', 'Any city'], ...cities.map((c) => [c.id, c.name] as const)]} />
          <Select label="Category" value={list.filters.category} onChange={(v) => list.setFilter('category', v)}
            options={[['', 'Any category'], ...ACTIVITY_CATEGORIES.map((c) => [c, categoryLabel(c)] as const)]} />
          <Select label="Show" value={list.filters.visibility} onChange={(v) => list.setFilter('visibility', v)} options={VISIBILITY} />
          <Select label="Sort" value={list.filters.sort} onChange={(v) => list.setFilter('sort', v)} options={SORT} />
        </div>
        <Button variant="accent" className="h-11" onClick={() => setForm('new')}><Plus className="h-4 w-4" />Add activity</Button>
      </Toolbar>
      <ListCard list={list} empty="No activities found">
        {(activities) => (
          <div className="sm:overflow-x-auto">
            <table className={TABLE}>
              <thead><tr className={HEAD_ROW}><th>Activity</th><th>City</th><th>Category</th><th>Used</th><th>Actions</th></tr></thead>
              <tbody>
                {activities.map((a) => (
                  <tr key={a.id} className={ROW}>
                    <td data-title>
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-navy [overflow-wrap:anywhere]">{a.name}</span>
                        {a.hiddenAt ? <Badge variant="danger"><EyeOff className="h-3 w-3" />Hidden</Badge>
                          : a.cityHidden && <Badge variant="danger"><EyeOff className="h-3 w-3" />City hidden</Badge>}
                      </span>
                    </td>
                    <td data-label="City">{a.cityName}</td>
                    <td data-label="Category">{categoryLabel(a.category)}</td>
                    <td data-label="Used">{plural(a.usedCount, 'time')}</td>
                    <td className="max-sm:!block max-sm:pt-2">
                      <RowActions name={a.name} kind="activity" url={`/api/admin/activities/${a.id}`} hidden={Boolean(a.hiddenAt)}
                        inUse={a.usedCount > 0} onEdit={() => setForm(a)} ask={ask} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ListCard>
      {form && (
        <ActivityForm
          activity={form === 'new' ? null : form}
          cities={cities}
          onClose={() => setForm(null)}
          onSaved={(message) => { setForm(null); announce(message); void list.mutate() }}
        />
      )}
      {dialog}
    </>
  )
}
