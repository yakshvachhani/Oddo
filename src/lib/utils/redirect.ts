/** `next` if it is a path on this site, otherwise the dashboard. */
export function safeRedirectPath(next: string | null): string {
  // One leading slash, then printable ASCII without backslashes: browsers read "//x" and "/\x" as another site
  return next && /^\/(?!\/)[\x21-\x5b\x5d-\x7e]*$/.test(next) ? next : '/dashboard'
}
