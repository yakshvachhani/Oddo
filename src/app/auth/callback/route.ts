import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { safeRedirectPath } from '@/lib/utils/redirect'

// The address is relative on purpose: behind a proxy (e.g. Render) request.url
// names the server's own host (localhost), not the site's.
const redirect = (path: string) => new NextResponse(null, { status: 307, headers: { Location: path } })

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const next = safeRedirectPath(searchParams.get('next'))

  if (code) {
    const supabase = await createSupabaseServerClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return redirect(next)
  }

  // access_denied with no error_code = the person pressed Cancel at Google.
  // (Expired email links are access_denied too, but carry an error_code.)
  const cancelled = searchParams.get('error') === 'access_denied' && !searchParams.get('error_code')
  const query = new URLSearchParams({ error: cancelled ? 'auth_cancelled' : 'auth_callback_failed' })
  if (next !== '/dashboard') query.set('redirectTo', next)
  return redirect(`/login?${query}`)
}
