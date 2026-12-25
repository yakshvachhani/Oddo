'use client'

// ============================================================
// Mounted once in the signed-in layout. Keeps offline copies honest:
// sign-out (any tab) and user change delete them, old or revoked ones are
// dropped, and the rest refresh whenever the connection is back.
// Renders nothing.
// ============================================================

import { useEffect } from 'react'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { clearAllOffline, pruneOffline } from '@/lib/offline/offlineStore'
import { syncOffline } from '@/lib/offline/sync'

export function OfflineSync() {
  useEffect(() => {
    void syncOffline()
    const onOnline = () => void syncOffline()
    window.addEventListener('online', onOnline)

    const supabase = createSupabaseBrowserClient()
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') void clearAllOffline()
      else if (session?.user?.id) pruneOffline(session.user.id)
    })
    return () => {
      window.removeEventListener('online', onOnline)
      data.subscription.unsubscribe()
    }
  }, [])
  return null
}
