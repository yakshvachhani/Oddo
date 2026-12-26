// PATCH  /api/admin/activities/[activityId] — edit all fields, or { hidden }
// DELETE /api/admin/activities/[activityId] — only when no trip uses it

import { NextRequest } from 'next/server'
import { requireAdmin, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { runAdminAction } from '@/lib/admin/actions'
import { hiddenOrFields } from '@/lib/admin/http'
import { assertActivityOk, changedFields, lockActivity } from '@/lib/admin/places'
import { parseBody } from '@/lib/validation/parseBody'
import { activityBodySchema, visibilityActionSchema } from '@/lib/validation/admin.schema'

export const PATCH = withErrorHandler(
  async (request: NextRequest, { params }: { params: { activityId: string } }) => {
    const { userId } = await requireAdmin(request)
    const data = await parseBody(request, hiddenOrFields(visibilityActionSchema, activityBodySchema))
    return apiSuccess(await runAdminAction(userId, async (tx) => {
      const activity = await lockActivity(tx, params.activityId)
      const target = { targetType: 'ACTIVITY' as const, targetId: activity.id, targetLabel: `${activity.name} (${activity.city.name})` }

      if ('hidden' in data) {
        if (Boolean(activity.hiddenAt) === data.hidden) {
          throw new ApiError(409, data.hidden ? 'This activity is already hidden.' : 'This activity is already visible.')
        }
        await tx.activity.update({ where: { id: activity.id }, data: { hiddenAt: data.hidden ? new Date() : null } })
        return { result: { id: activity.id }, audit: { ...target, action: data.hidden ? 'ACTIVITY_HIDDEN' : 'ACTIVITY_SHOWN' } }
      }

      const changed = changedFields(activity, data)
      await assertActivityOk(tx, data, activity.id)
      await tx.activity.update({ where: { id: activity.id }, data })
      return { result: { id: activity.id }, audit: { ...target, action: 'ACTIVITY_EDITED', details: { changed } } }
    }))
  }
)

export const DELETE = withErrorHandler(
  async (request: NextRequest, { params }: { params: { activityId: string } }) => {
    const { userId } = await requireAdmin(request)
    return apiSuccess(await runAdminAction(userId, async (tx) => {
      const activity = await lockActivity(tx, params.activityId)
      if (await tx.itineraryItem.count({ where: { activityId: activity.id } })) {
        throw new ApiError(409, `${activity.name} is used in trips, so it can only be hidden.`)
      }
      await tx.activity.delete({ where: { id: activity.id } })
      return {
        result: { id: activity.id },
        audit: { action: 'ACTIVITY_DELETED', targetType: 'ACTIVITY', targetId: activity.id, targetLabel: `${activity.name} (${activity.city.name})` },
      }
    }))
  }
)
