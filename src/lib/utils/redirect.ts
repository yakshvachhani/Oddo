/** `next` if it is a path on this site, otherwise the dashboard. */
export function safeRedirectPath(next: string | null): string {
  // One leading slash, then printable ASCII without backslashes: browsers read "//x" and "/\x" as another site
  return next && /^\/(?!\/)[\x21-\x5b\x5d-\x7e]*$/.test(next) && isPlainPath(next.split(/[?#]/)[0])
    ? next
    : '/dashboard'
}

/** The path must stay harmless however often it is decoded or normalised. */
function isPlainPath(path: string): boolean {
  try {
    for (let previous = ''; path !== previous; ) {
      previous = path
      path = decodeURIComponent(path)
      // No control characters, backslashes, empty segments, or "." and ".." (they can leave "//x" behind)
      if (/[\x00-\x1f\x7f\\]|\/\/|\/\.\.?(\/|$)/.test(path)) return false
    }
    return true
  } catch {
    return false // broken %-encoding
  }
}
