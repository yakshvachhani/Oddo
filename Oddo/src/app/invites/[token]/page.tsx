'use client'

// ============================================================
// Feature 7: Invite Acceptance Page
// Route: /invites/[token]
// ============================================================

import React, { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Users, Calendar, Check, X, AlertCircle, LogIn } from 'lucide-react'
import { getInviteByToken, acceptInvite, declineInvite } from '@/lib/api/members'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { formatDisplayDate } from '@/lib/utils/date'
import type { TripInviteInfo } from '@/types/collaboration'

export default function InviteAcceptPage() {
  const params = useParams()
  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()
  const token = typeof params?.token === 'string' ? params.token : ''

  const [invite, setInvite] = useState<TripInviteInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isActing, setIsActing] = useState(false)
  const [declined, setDeclined] = useState(false)

  useEffect(() => {
    if (!token) return
    let active = true
    setIsLoading(true)
    getInviteByToken(token)
      .then((data) => {
        if (active) setInvite(data)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Invite not found.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  const handleAccept = async () => {
    setIsActing(true)
    setActionError(null)
    try {
      const result = await acceptInvite(token)
      router.push(`/trips/${result.tripId}`)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not accept invite.')
      setIsActing(false)
    }
  }

  const handleDecline = async () => {
    setIsActing(true)
    setActionError(null)
    try {
      await declineInvite(token)
      setDeclined(true)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not decline invite.')
    } finally {
      setIsActing(false)
    }
  }

  if (isLoading || isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <Spinner size="lg" label="Loading trip invitation..." />
      </div>
    )
  }

  if (error || !invite) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
          <div className="h-12 w-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Invite Unavailable</h1>
          <p className="text-sm text-slate-500">
            {error || 'This invitation link is invalid or has expired.'}
          </p>
          <Link href="/dashboard" className="inline-block">
            <Button variant="secondary">Go to Dashboard</Button>
          </Link>
        </div>
      </div>
    )
  }

  if (declined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Invitation Declined</h1>
          <p className="text-sm text-slate-500">
            You declined the invitation to collaborate on <strong>{invite.trip?.title}</strong>.
          </p>
          <Link href="/trips" className="inline-block">
            <Button variant="secondary">Back to My Trips</Button>
          </Link>
        </div>
      </div>
    )
  }

  const inviterName = invite.invitedBy.fullName || invite.invitedBy.email

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
        {invite.trip?.coverImageUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={invite.trip.coverImageUrl}
            alt={invite.trip.title}
            className="w-full h-40 object-cover"
          />
        )}

        <div className="p-8 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-primary-700 bg-primary-50 px-3 py-1 rounded-full border border-primary-200/70">
            <Users className="h-3.5 w-3.5" />
            Trip Collaboration Invite
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-black text-slate-900">
              {invite.trip?.title || 'GlobeTrotter Trip'}
            </h1>
            <p className="text-sm text-slate-600">
              <strong>{inviterName}</strong> invited <strong>{invite.email}</strong> to join as{' '}
              <span className="font-semibold">
                {invite.role === 'EDITOR' ? 'Editor (can edit itinerary)' : 'Viewer (read-only)'}
              </span>
              .
            </p>
          </div>

          {invite.trip && (
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
              <Calendar className="h-4 w-4 text-primary-600" />
              <span>
                {formatDisplayDate(invite.trip.startDate)} – {formatDisplayDate(invite.trip.endDate)}
              </span>
            </div>
          )}

          {actionError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          {!user ? (
            <div className="space-y-3 pt-2">
              <p className="text-xs text-slate-500">
                Sign in with <strong>{invite.email}</strong> to accept this invitation.
              </p>
              <Link href={`/login?redirectTo=${encodeURIComponent(`/invites/${token}`)}`}>
                <Button className="w-full font-bold">
                  <LogIn className="h-4 w-4" />
                  Sign In to Accept
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-3 pt-2">
              <Button
                variant="primary"
                className="flex-1 font-bold"
                isLoading={isActing}
                onClick={handleAccept}
              >
                <Check className="h-4 w-4" />
                Accept Invite
              </Button>
              <Button
                variant="secondary"
                disabled={isActing}
                onClick={handleDecline}
              >
                <X className="h-4 w-4" />
                Decline
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
