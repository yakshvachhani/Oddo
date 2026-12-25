// Offline reading of a saved trip's print page. Opt-in: this file is only
// registered after the user saves a trip for offline use, and it is
// unregistered (and its caches deleted) on logout.
// It caches only:
//   - /_next/static/*  (build output, identical for everyone)
//   - the page shell of /trips/<id>/print (a client page: the HTML holds no
//     trip data; the data comes from the browser's own saved copy)
// It never touches /api/*, so no trip data or booking codes are cached here.
const CACHE = 'gt-offline-v1'
const PRINT_PAGE = /^\/trips\/[0-9a-f-]{36}\/print\/?$/i

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)) }
        return res
      }))
    )
    return
  }

  if (req.mode === 'navigate' && PRINT_PAGE.test(url.pathname)) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, copy)) }
        return res
      }).catch(() => caches.match(url.pathname).then((hit) => hit || Response.error()))
    )
  }
})
