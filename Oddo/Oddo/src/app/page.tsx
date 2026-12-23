import { redirect } from 'next/navigation'

/**
 * Root page — redirects to /dashboard if authenticated,
 * or /login if not.
 * Middleware handles the actual redirect; this is a fallback.
 */
export default function RootPage() {
  redirect('/dashboard')
}
