// Addresses for server redirects and links.
// Behind a proxy (Render) request.url names the server's own host (localhost:10000),
// and Host / X-Forwarded-Host are chosen by whoever sends the request. So in
// production the only address used is the configured NEXT_PUBLIC_APP_URL.

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '0.0.0.0', '[::1]']

/** The site's public origin in production; null in development or if it isn't configured. */
export function publicOrigin(): string | null {
  if (process.env.NODE_ENV !== 'production') return null
  try {
    const url = new URL(process.env.NEXT_PUBLIC_APP_URL ?? '')
    return /^https?:$/.test(url.protocol) && !LOCAL_HOSTS.includes(url.hostname) ? url.origin : null
  } catch {
    return null
  }
}

/** `path` on the public site. Without a public origin it stays relative: the browser uses the address it is on. */
export const siteUrl = (path: string) => `${publicOrigin() ?? ''}${path}`
