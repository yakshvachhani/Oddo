// Add / edit / hide / delete for cities and activities. Each runs inside
// runAdminAction, so the change and its audit entry are saved together.

import type { Prisma } from '@prisma/client'
import { ApiError } from '@/lib/auth/helpers'
import type { ActivityBody, CityBody } from '@/lib/validation/admin.schema'

type Tx = Prisma.TransactionClient

const norm = (v: unknown) => (v === null || v === undefined ? null : typeof v === 'object' ? Number(String(v)) : v)

/** Names of the fields that differ (Decimals compared as numbers). */
export function changedFields(before: Record<string, unknown>, after: Record<string, unknown>): string[] {
  const changed = Object.keys(after).filter((k) => norm(before[k]) !== norm(after[k]))
  if (changed.length === 0) throw new ApiError(400, 'Nothing was changed.')
  return changed
}

// FOR UPDATE: a trip can't start using the row between "is it used?" and the delete
export async function lockCity(tx: Tx, id: string) {
  await tx.$executeRaw`SELECT 1 FROM cities WHERE id = ${id} FOR UPDATE`
  const city = await tx.city.findUnique({ where: { id } })
  if (!city) throw new ApiError(404, 'City not found.')
  return city
}

export async function lockActivity(tx: Tx, id: string) {
  await tx.$executeRaw`SELECT 1 FROM activities WHERE id = ${id} FOR UPDATE`
  const activity = await tx.activity.findUnique({ where: { id }, include: { city: { select: { name: true } } } })
  if (!activity) throw new ApiError(404, 'Activity not found.')
  return activity
}

export async function assertCityUnique(tx: Tx, data: CityBody, exceptId?: string) {
  const twin = await tx.city.findFirst({
    where: { name: { equals: data.name, mode: 'insensitive' }, countryCode: data.countryCode, ...(exceptId ? { NOT: { id: exceptId } } : {}) },
    select: { id: true },
  })
  if (twin) throw new ApiError(409, `${data.name} (${data.countryCode}) already exists.`)
}

export async function assertActivityOk(tx: Tx, data: ActivityBody, exceptId?: string) {
  const city = await tx.city.findUnique({ where: { id: data.cityId }, select: { name: true } })
  if (!city) throw new ApiError(400, 'cityId: Choose a city')
  const twin = await tx.activity.findFirst({
    where: { cityId: data.cityId, name: { equals: data.name, mode: 'insensitive' }, ...(exceptId ? { NOT: { id: exceptId } } : {}) },
    select: { id: true },
  })
  if (twin) throw new ApiError(409, `${city.name} already has an activity called ${data.name}.`)
  return city
}
