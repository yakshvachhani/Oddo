// The "logged-in user" seen by the stubbed Supabase client.

export type TestSession = { id: string; email: string } | null

let current: TestSession = null

export const setSession = (session: TestSession) => {
  current = session
}

export const getSession = () => current
