// Turn on the offline page shell for this device (called when the user saves a trip).
// The page shell and the scripts of the page the user is looking at are copied
// into Cache Storage so the print page can open without a connection.

export const OFFLINE_SHELL_CACHE = 'gt-offline-v1'

export async function enableOfflineShell(): Promise<boolean> {
  try {
    if (!('serviceWorker' in navigator) || typeof caches === 'undefined') return false
    await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    const cache = await caches.open(OFFLINE_SHELL_CACHE)
    const assets = performance
      .getEntriesByType('resource')
      .map((e) => new URL(e.name))
      .filter((u) => u.origin === location.origin && u.pathname.startsWith('/_next/static/'))
      .map((u) => u.href)
    await Promise.allSettled([cache.add(location.pathname), ...assets.map((a) => cache.add(a))])
    return true
  } catch {
    return false
  }
}
