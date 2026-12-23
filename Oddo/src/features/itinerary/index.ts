// Public exports for Module A: Trip & Day-Wise Itinerary Builder
export { TripFormModal } from './TripFormModal'
export { DayTimeline } from './DayTimeline'
export { PackingChecklist } from './PackingChecklist'
export { useItineraryState } from './useItineraryState'
export type { TripFormInput } from './useItineraryState'
export {
  TIME_SLOTS,
  SLOT_META,
  PACKING_CATEGORIES,
  PACKING_CATEGORY_LABELS,
  buildDateRange,
  generateDaysForTrip,
  recalculateSlotTimestamps,
  moveActivityBetweenDays,
  applyOptimizedOrderToDay,
  computePackingProgress,
  instantiatePackingTemplate,
  DEFAULT_PACKING_TEMPLATES,
  createSampleTrip,
} from './itineraryUtils'
