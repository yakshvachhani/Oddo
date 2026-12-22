// ============================================================
// Print / PDF Export Helpers
// ============================================================

/**
 * Triggers the browser's Print / Save as PDF dialog with a clean temporary title.
 */
export function printTripItinerary(tripTitle?: string): void {
  if (typeof window === 'undefined') return

  const originalTitle = document.title
  const safeTitle = tripTitle
    ? `${tripTitle.replace(/[\\/:*?"<>|]+/g, '').trim()} - GlobeTrotter Itinerary`
    : 'GlobeTrotter Itinerary'

  document.title = safeTitle

  const restoreTitle = () => {
    document.title = originalTitle
    window.removeEventListener('afterprint', restoreTitle)
  }

  window.addEventListener('afterprint', restoreTitle)
  window.print()

  // Fallback in case afterprint does not fire in some browsers
  setTimeout(restoreTitle, 1500)
}
