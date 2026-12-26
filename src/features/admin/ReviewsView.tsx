'use client'

import { Eye, EyeOff, ExternalLink, Star, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import type { AdminReviewRow } from '@/lib/admin/types'
import { ListCard, PageHeader, SearchBox, Select, Toolbar, send, useAdminList, useConfirm, utcDateTime } from './kit'

export function ReviewsView() {
  const list = useAdminList<AdminReviewRow>('/api/admin/reviews', { visibility: 'all', sort: 'newest' })
  const { ask, dialog, notice } = useConfirm(() => list.mutate())
  const url = (r: AdminReviewRow) => `/api/admin/reviews/${r.id}`
  const what = (r: AdminReviewRow) => `${r.authorName}'s review of ${r.placeName}`

  return (
    <>
      <PageHeader title="Reviews" description="Hide a review to take it off the site, or delete it for good." />
      {notice}
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} placeholder="Search place, author or text" />
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <Select label="Show" value={list.filters.visibility} onChange={(v) => list.setFilter('visibility', v)}
            options={[['all', 'All reviews'], ['visible', 'Visible'], ['hidden', 'Hidden']]} />
          <Select label="Sort" value={list.filters.sort} onChange={(v) => list.setFilter('sort', v)}
            options={[['newest', 'Newest'], ['oldest', 'Oldest'], ['lowest', 'Lowest rated'], ['highest', 'Highest rated']]} />
        </div>
      </Toolbar>
      <ListCard list={list} empty="No reviews found">
        {(reviews) => (
          <ul className="divide-y divide-sand">
            {reviews.map((r) => (
              <li key={r.id} className="space-y-2 py-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="font-sans text-sm font-semibold text-navy">{r.placeName}</h2>
                  <span className="inline-flex items-center gap-1 text-sm text-ink" aria-label={`${r.rating} out of 5`}>
                    <Star className="h-4 w-4 fill-gold text-gold" />{r.rating}/5
                  </span>
                  {r.hiddenAt && <Badge variant="danger"><EyeOff className="h-3 w-3" />Hidden</Badge>}
                </div>
                <p className="whitespace-pre-line text-sm text-ink [overflow-wrap:anywhere]">{r.comment}</p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted [overflow-wrap:anywhere]">
                    {r.authorName} · {r.authorEmail} · {utcDateTime(r.createdAt)}
                  </p>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {r.photoUrl && (
                      <a href={r.photoUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-ocean hover:underline">
                        <ExternalLink className="h-4 w-4" />Photo
                      </a>
                    )}
                    {r.hiddenAt ? (
                      <Button size="sm" variant="secondary" onClick={() => ask({
                        title: 'Show this review again?', confirmLabel: 'Show', done: 'The review is visible again.',
                        message: `${what(r)} will appear on the Discover page again.`,
                        run: () => send(url(r), 'PATCH', { hidden: false }),
                      })}><Eye className="h-4 w-4" />Show</Button>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => ask({
                        title: 'Hide this review?', confirmLabel: 'Hide', done: 'The review is hidden.',
                        message: `${what(r)} will disappear from the site. You can show it again later.`,
                        run: () => send(url(r), 'PATCH', { hidden: true }),
                      })}><EyeOff className="h-4 w-4" />Hide</Button>
                    )}
                    <Button size="sm" variant="secondary" className="text-red-700" onClick={() => ask({
                      title: 'Delete this review?', confirmLabel: 'Delete for good', danger: true, done: 'The review was deleted.',
                      message: `${what(r)} will be deleted permanently. This can't be undone. If you may want it back, hide it instead.`,
                      run: () => send(url(r), 'DELETE'),
                    })}><Trash2 className="h-4 w-4" />Delete</Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </ListCard>
      {dialog}
    </>
  )
}
