// ============================================================
// Itinerary write helpers shared by route handlers.
// Run inside a Prisma transaction so items and their linked
// budget rows are created/removed together.
// ============================================================

import type { Prisma } from '@prisma/client'
import type { CreateItineraryItemInput } from '@/lib/validation/itinerary.schema'

type Tx = Prisma.TransactionClient

/** BR-13: create an item and, when it has a cost, its linked BudgetItem. */
export async function createItemWithBudget(
  tx: Tx,
  args: { tripId: string; dayId: string; tripCurrency: string; data: CreateItineraryItemInput }
) {
  const { estimatedCost, ...rest } = args.data
  const item = await tx.itineraryItem.create({
    data: { dayId: args.dayId, estimatedCost: estimatedCost ?? null, ...rest },
    include: { activity: { select: { id: true, name: true, rating: true } } },
  })

  if (estimatedCost && estimatedCost > 0) {
    await tx.budgetItem.create({
      data: {
        tripId: args.tripId,
        itineraryItemId: item.id,
        category: 'ACTIVITY',
        label: item.title,
        amount: estimatedCost,
        currency: rest.currency ?? args.tripCurrency,
      },
    })
  }

  return item
}

/**
 * BR-09: delete items together with their linked BudgetItems.
 * The BudgetItem → ItineraryItem relation is SET NULL in the schema,
 * so deleting items alone would leave orphaned budget rows.
 */
export async function deleteItemsWithBudget(tx: Tx, where: Prisma.ItineraryItemWhereInput) {
  const items = await tx.itineraryItem.findMany({ where, select: { id: true } })
  if (items.length === 0) return 0
  const ids = items.map((i) => i.id)
  await tx.budgetItem.deleteMany({ where: { itineraryItemId: { in: ids } } })
  const { count } = await tx.itineraryItem.deleteMany({ where: { id: { in: ids } } })
  return count
}
