// PATCH  /api/admin/cities/[cityId] — edit all fields, or { hidden } to hide/show
// DELETE /api/admin/cities/[cityId] — only when nothing uses it

import { NextRequest } from 'next/server'
import { requireAdmin, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { runAdminAction } from '@/lib/admin/actions'
import { assertCityUnique, changedFields, lockCity } from '@/lib/admin/places'
import { parseBody } from '@/lib/validation/parseBody'
import { cityBodySchema, visibilityActionSchema } from '@/lib/validation/admin.schema'
import { hiddenOrFields } from '@/lib/admin/http'

export const PATCH = withErrorHandler(
  async (request: NextRequest, { params }: { params: { cityId: string } }) => {
    const { userId } = await requireAdmin(request)
    const data = await parseBody(request, hiddenOrFields(visibilityActionSchema, cityBodySchema))
    return apiSuccess(await runAdminAction(userId, async (tx) => {
      const city = await lockCity(tx, params.cityId)
      const target = { targetType: 'CITY' as const, targetId: city.id, targetLabel: `${city.name}, ${city.country}` }

      if ('hidden' in data) {
        if (Boolean(city.hiddenAt) === data.hidden) {
          throw new ApiError(409, data.hidden ? 'This city is already hidden.' : 'This city is already visible.')
        }
        await tx.city.update({ where: { id: city.id }, data: { hiddenAt: data.hidden ? new Date() : null } })
        return { result: { id: city.id }, audit: { ...target, action: data.hidden ? 'CITY_HIDDEN' : 'CITY_SHOWN' } }
      }

      const changed = changedFields(city, data)
      await assertCityUnique(tx, data, city.id)
      await tx.city.update({ where: { id: city.id }, data })
      return { result: { id: city.id }, audit: { ...target, action: 'CITY_EDITED', details: { changed } } }
    }))
  }
)

export const DELETE = withErrorHandler(
  async (request: NextRequest, { params }: { params: { cityId: string } }) => {
    const { userId } = await requireAdmin(request)
    return apiSuccess(await runAdminAction(userId, async (tx) => {
      const city = await lockCity(tx, params.cityId)
      const [days, saved, activities] = await Promise.all([
        tx.itineraryDay.count({ where: { cityId: city.id } }),
        tx.savedDestination.count({ where: { cityId: city.id } }),
        tx.activity.count({ where: { cityId: city.id } }),
      ])
      if (days || saved) throw new ApiError(409, `${city.name} is used in trips or saved lists, so it can only be hidden.`)
      if (activities) throw new ApiError(409, `${city.name} still has activities. Delete them first, or hide the city.`)
      await tx.city.delete({ where: { id: city.id } })
      return {
        result: { id: city.id },
        audit: { action: 'CITY_DELETED', targetType: 'CITY', targetId: city.id, targetLabel: `${city.name}, ${city.country}` },
      }
    }))
  }
)
