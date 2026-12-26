'use client'

// ============================================================
// Trip invite landing page — /invite/[token]
// The owner shares this link by hand (no email is sent). Accepting needs a
// logged-in account whose VERIFIED email matches the one invited; the server
// enforces that, this page just explains the outcome.
// ============================================================

import React, { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import useSWR from 'swr'
import { Users, ShieldCheck, AlertCircle } from 'lucide-react'
import { apiClient, ApiClientError } from '@/lib/api/client'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { formatDisplayDate } from '@/lib/utils/date'

type InvitePreview = {
  tripTitle: string
  invitedBy: string | null
  role: 'EDITOR' | 'VIEWER'
  expiresAt: string
  emailVerified: boolean
  emailMatches: boolean
}

export default function InvitePage() {
  const params = useParams()
  const router = useRouter()
  const token = typeof params?.token === 'string' ? params.token : ''
  const base = `/api/invites/${encodeURIComponent(token)}`

  const { data, error, isLoading } = useSWR(token ? base : null, (u: string) => apiClient<InvitePreview>(u), {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  })
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const respond = async (action: 'accept' | 'decline') => {
    setBusy(action)
    setActionError(null)
    try {
      const result = await apiClient<{ tripId?: string }>(`${base}/${action}`, { method: 'POST' })
      router.push(action === 'accept' && result?.tripId ? `/trips/${result.tripId}` : '/trips')
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Something went wrong.')
      setBusy(null)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" label="Checking your invite..." />
      </div>
    )
  }

  if (error || !data) {
    const status = error instanceof ApiClientError ? error.statusCode : undefined
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-3">
        <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
        <h1 className="font-serif text-xl font-semibold text-[#14243A]">
          {status === 410 ? 'This invite has expired' : 'This invite is not valid'}
        </h1>
        <p className="text-sm text-muted">
          {error?.message ?? 'The link may have been used, replaced or revoked.'} Ask the trip owner for a new link.
        </p>
        <Link href="/trips">
          <Button variant="secondary">Go to my trips</Button>
        </Link>
      </div>
    )
  }

  const canAccept = data.emailVerified && data.emailMatches

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="rounded-2xl border border-[#EAE5DA] bg-white p-8 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#14243A] text-[#C6A66B] flex items-center justify-center shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Trip invitation</p>
            <h1 className="font-serif text-xl font-semibold text-[#14243A]">{data.tripTitle}</h1>
          </div>
        </div>

        <p className="text-sm text-[#252A31]">
          {data.invitedBy ? `${data.invitedBy} invited you` : 'You were invited'} to join as{' '}
          <strong>{data.role === 'EDITOR' ? 'an editor (can change the trip)' : 'a viewer (read only)'}</strong>.
          This invite expires on {formatDisplayDate(data.expiresAt)}.
        </p>

        {!data.emailVerified && (
          <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Your account&apos;s email address isn&apos;t verified yet. Verify it, then reopen this link.</span>
          </div>
        )}
        {data.emailVerified && !data.emailMatches && (
          <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              This invite was sent to a different email address than the account you&apos;re logged in with. Log out
              and sign in with the invited account to accept it.
            </span>
          </div>
        )}
        {actionError && <p className="text-sm text-red-700">{actionError}</p>}

        <div className="flex gap-2">
          <Button onClick={() => respond('accept')} isLoading={busy === 'accept'} disabled={!canAccept || busy !== null}>
            Accept invite
          </Button>
          <Button
            variant="secondary"
            onClick={() => respond('decline')}
            isLoading={busy === 'decline'}
            disabled={!canAccept || busy !== null}
          >
            Decline
          </Button>
        </div>
      </div>
    </div>
  )
}
