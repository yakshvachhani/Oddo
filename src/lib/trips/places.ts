// A city or activity an admin has hidden can't be newly added to a trip.
// Trips that already use it are left alone.

import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/auth/helpers'

export async function assertCityAvailable(cityId: string) {
  if (!(await prisma.city.findFirst({ where: { id: cityId, hiddenAt: null }, select: { id: true } }))) {
    throw new ApiError(400, 'This city is no longer available.')
  }
}

export async function assertActivityAvailable(activityId: string) {
  const found = await prisma.activity.findFirst({
    where: { id: activityId, hiddenAt: null, city: { is: { hiddenAt: null } } },
    select: { id: true },
  })
  if (!found) throw new ApiError(400, 'This activity is no longer available.')
}
