// The "logged-in user" seen by the stubbed Supabase client.

export type TestSession = { id: string; email: string } | null

let current: TestSession = null

export const setSession = (session: TestSession) => {
  current = session
}

export const getSession = () => current

/**
 * In-memory stand-in for the private trip-photos bucket. Mirrors the
 * storage.objects policies: callers may only touch "<their uid>/..." paths.
 */
export const fakeBucket = new Map<string, { contentType: string; bytes: number }>()

export const ownsPath = (path: string) => {
  const session = getSession()
  return Boolean(session && path.split('/')[0] === session.id)
}
