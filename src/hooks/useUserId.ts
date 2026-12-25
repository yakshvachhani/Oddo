'use client'

import { useEffect, useState } from 'react'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'

/**
 * The signed-in user's id, only used to key per-user data kept in this browser
 * (never for access decisions). null until known, and when signed out.
 */
export function useUserId(): string | null {
  const [id, setId] = useState<string | null>(null)
  useEffect(() => {
    const supabase = createSupabaseBrowserClient()
    void supabase.auth.getSession().then(({ data }) => setId(data.session?.user?.id ?? null))
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setId(session?.user?.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  return id
}
