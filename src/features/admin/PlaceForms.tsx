'use client'

// Add / edit forms for cities and activities. "Continue" checks the fields with
// the same schema the server uses, then a second step asks for confirmation.

import * as React from 'react'
import type { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Modal, ModalActions } from '@/components/ui/Modal'
import type { AdminActivityRow, AdminCityRow } from '@/lib/admin/types'
import { ACTIVITY_CATEGORIES, CURRENCIES, activityBodySchema, cityBodySchema } from '@/lib/validation/admin.schema'
import { Select, send, type Option } from './kit'

export const categoryLabel = (c: string) => c.charAt(0) + c.slice(1).toLowerCase()

type Values = Record<string, string>

/** '' means "not set"; anything that isn't a number stays text, so the schema reports it. */
const numberOrNull = (v: string) => (v.trim() === '' ? null : Number.isNaN(Number(v)) ? v : Number(v))

function usePlaceForm({ initial, toBody, schema, url, isNew, onSaved, kind }: {
  initial: Values
  toBody: (v: Values) => unknown
  schema: z.ZodTypeAny
  url: string
  isNew: boolean
  kind: string
  onSaved: (message: string) => void
}) {
  const [values, setValues] = React.useState(initial)
  const [errors, setErrors] = React.useState<Values>({})
  const [confirming, setConfirming] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [failed, setFailed] = React.useState<string | null>(null)

  const bind = (name: string) => ({
    id: `place-${name}`,
    value: values[name],
    error: errors[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [name]: e.target.value })),
  })
  const set = (name: string) => (value: string) => setValues((v) => ({ ...v, [name]: value }))

  const review = (e: React.FormEvent) => {
    e.preventDefault()
    setFailed(null)
    const result = schema.safeParse(toBody(values))
    if (result.success) {
      setErrors({})
      setConfirming(true)
      return
    }
    const found: Values = {}
    for (const issue of result.error.issues) found[String(issue.path[0])] ??= issue.message
    setErrors(found)
    document.getElementById(`place-${Object.keys(found)[0]}`)?.focus()
  }

  const save = async () => {
    setBusy(true)
    setFailed(null)
    try {
      await send(url, isNew ? 'POST' : 'PATCH', toBody(values))
      onSaved(`${values.name.trim()} was ${isNew ? 'added' : 'saved'}.`)
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'Could not save. Please try again.')
      setBusy(false)
    }
  }

  /** The dialog body: the fields, or the confirmation once they are valid. */
  const render = (fields: React.ReactNode, onClose: () => void) =>
    confirming ? (
      <div className="space-y-4">
        <p className="text-sm text-ink">
          {isNew
            ? <>Add <strong>{values.name.trim()}</strong>? Everyone will see it on the Discover page straight away.</>
            : <>Save the changes to <strong>{values.name.trim()}</strong>? Everyone will see them straight away, including in trips that use this {kind}.</>}
        </p>
        <p className="text-xs text-muted">This will be recorded in the audit log.</p>
        {failed && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{failed}</p>}
        <ModalActions>
          <Button variant="secondary" disabled={busy} onClick={() => setConfirming(false)}>Back</Button>
          <Button isLoading={busy} onClick={() => void save()}>{isNew ? `Add ${kind}` : 'Save changes'}</Button>
        </ModalActions>
      </div>
    ) : (
      <form onSubmit={review} noValidate className="space-y-4">
        {fields}
        <ModalActions>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Continue</Button>
        </ModalActions>
      </form>
    )

  return { values, bind, set, errors, render, busy }
}

function Choice({ label, value, onChange, options, error, id }: {
  label: string; value: string; onChange: (v: string) => void; options: readonly Option[]; error?: string; id?: string
}) {
  return (
    <div id={id} tabIndex={-1} className="flex min-w-0 flex-col gap-1.5">
      <span className="text-xs font-semibold uppercase tracking-wider text-ink" aria-hidden>{label}</span>
      <Select label={label} value={value} onChange={onChange} options={options} className="w-full" />
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  )
}

const TWO = 'grid gap-4 sm:grid-cols-2'

export function CityForm({ city, onClose, onSaved }: { city: AdminCityRow | null; onClose: () => void; onSaved: (m: string) => void }) {
  const form = usePlaceForm({
    kind: 'city',
    isNew: !city,
    url: city ? `/api/admin/cities/${city.id}` : '/api/admin/cities',
    schema: cityBodySchema,
    onSaved,
    initial: {
      name: city?.name ?? '', country: city?.country ?? '', countryCode: city?.countryCode ?? '', description: city?.description ?? '',
      imageUrl: city?.imageUrl ?? '', latitude: city?.latitude ?? '', longitude: city?.longitude ?? '', timezone: city?.timezone ?? '',
    },
    toBody: (v) => ({ ...v, latitude: numberOrNull(v.latitude), longitude: numberOrNull(v.longitude) }),
  })
  const { bind } = form
  return (
    <Modal isOpen onClose={form.busy ? () => {} : onClose} size="lg" title={city ? `Edit ${city.name}` : 'Add a city'}>
      {form.render(
        <>
          <Input label="Name" {...bind('name')} />
          <div className={TWO}>
            <Input label="Country" {...bind('country')} />
            <Input label="Country code" placeholder="JP" maxLength={2} {...bind('countryCode')} />
          </div>
          <Textarea label="Description" rows={4} {...bind('description')} />
          <Input label="Image link" placeholder="https://…" inputMode="url" {...bind('imageUrl')} />
          <div className={TWO}>
            <Input label="Latitude" inputMode="text" placeholder="35.6762" {...bind('latitude')} />
            <Input label="Longitude" inputMode="text" placeholder="139.6503" {...bind('longitude')} />
          </div>
          <Input label="Time zone" placeholder="Asia/Tokyo" {...bind('timezone')} />
        </>,
        onClose
      )}
    </Modal>
  )
}

export function ActivityForm({ activity, cities, onClose, onSaved }: {
  activity: AdminActivityRow | null
  cities: Array<{ id: string; name: string; country: string }>
  onClose: () => void
  onSaved: (m: string) => void
}) {
  const form = usePlaceForm({
    kind: 'activity',
    isNew: !activity,
    url: activity ? `/api/admin/activities/${activity.id}` : '/api/admin/activities',
    schema: activityBodySchema,
    onSaved,
    initial: {
      name: activity?.name ?? '', cityId: activity?.cityId ?? '', category: activity?.category ?? 'SIGHTSEEING',
      description: activity?.description ?? '', address: activity?.address ?? '', durationMinutes: activity?.durationMinutes?.toString() ?? '',
      estimatedCost: activity?.estimatedCost ?? '', currency: activity?.currency ?? 'USD', rating: activity?.rating ?? '', imageUrl: activity?.imageUrl ?? '',
    },
    toBody: (v) => ({
      ...v, durationMinutes: numberOrNull(v.durationMinutes), estimatedCost: numberOrNull(v.estimatedCost), rating: numberOrNull(v.rating),
    }),
  })
  const { bind, values, set, errors } = form
  return (
    <Modal isOpen onClose={form.busy ? () => {} : onClose} size="lg" title={activity ? `Edit ${activity.name}` : 'Add an activity'}>
      {form.render(
        <>
          <Input label="Name" {...bind('name')} />
          <div className={TWO}>
            <Choice id="place-cityId" label="City" value={values.cityId} onChange={set('cityId')} error={errors.cityId}
              options={[['', 'Choose a city'], ...cities.map((c) => [c.id, `${c.name}, ${c.country}`] as const)]} />
            <Choice label="Category" value={values.category} onChange={set('category')} options={ACTIVITY_CATEGORIES.map((c) => [c, categoryLabel(c)] as const)} />
          </div>
          <Textarea label="Description" rows={4} {...bind('description')} />
          <Input label="Address" {...bind('address')} />
          <div className={TWO}>
            <Input label="Duration (minutes)" inputMode="numeric" {...bind('durationMinutes')} />
            <Input label="Rating (0 to 5)" inputMode="decimal" {...bind('rating')} />
          </div>
          <div className={TWO}>
            <Input label="Estimated cost" inputMode="decimal" {...bind('estimatedCost')} />
            <Choice label="Currency" value={values.currency} onChange={set('currency')} options={CURRENCIES.map((c) => [c, c] as const)} />
          </div>
          <Input label="Image link" placeholder="https://…" inputMode="url" {...bind('imageUrl')} />
        </>,
        onClose
      )}
    </Modal>
  )
}
