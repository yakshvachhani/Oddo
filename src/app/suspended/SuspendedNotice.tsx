'use client'

import { useEffect } from 'react'
import { LogOut, ShieldOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/hooks/useAuth'
import { clearAllOffline } from '@/lib/offline/offlineStore'

export function SuspendedNotice() {
  const { logout } = useAuth()

  useEffect(() => {
    void clearAllOffline()
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-sand bg-white p-6 text-center shadow-luxury sm:p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-700">
          <ShieldOff className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-semibold text-navy">Account suspended</h1>
        <p className="mt-3 text-sm text-ink">
          An administrator has suspended this account, so you can&apos;t use GlobeTrotter for now. Your trips have not been
          deleted. If your account is restored, everything will be there when you sign in again.
        </p>
        <Button className="mt-6 w-full" onClick={() => void logout()}>
          <LogOut className="h-4 w-4" />
          Log out
        </Button>
      </div>
    </main>
  )
}
