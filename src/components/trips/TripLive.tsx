'use client'

// ============================================================
// TripLiveProvider: keeps a trip page up to date while others edit it, and
// shows who else is here. Wrap a trip page in it; <TripLiveBar /> shows the
// status. Everything real still comes from our API: a nudge only makes the
// page re-fetch, and names come from the members API.
// ============================================================

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'
import useSWR, { mutate as mutateKeys } from 'swr'
import Link from 'next/link'
import { apiClient } from '@/lib/api/client'
import type { TripRosterMember } from '@/types'
import { useUserId } from '@/hooks/useUserId'
import { useTripChannel, type ChannelStatus, type NudgeScope } from '@/lib/realtime/useTripChannel'
import { resolvePresence, type PresentPerson } from '@/lib/realtime/presence'
import { removeOfflineTripForDevice } from '@/lib/offline/offlineStore'
import { keysForScope } from '@/lib/realtime/keys'

interface TripLiveValue {
  status: ChannelStatus
  people: PresentPerson[]
  /** itemId → name of the person editing it (never me) */
  editingByItem: Record<string, string>
  setEditing: (itemId: string | null) => void
  accessLost: boolean
}

const noop: TripLiveValue = { status: 'paused', people: [], editingByItem: {}, setEditing: () => {}, accessLost: false }
const Ctx = createContext<TripLiveValue>(noop)
export const useTripLive = () => useContext(Ctx)

export function TripLiveProvider({ tripId, children }: { tripId: string; children: React.ReactNode }) {
  const userId = useUserId()
  const [accessLost, setAccessLost] = useState(false)

  // Names come from the members API, never from the channel
  const { data: membersData } = useSWR(tripId ? `/api/trips/${tripId}/members` : null, (u: string) =>
    apiClient<{ members: TripRosterMember[] }>(u)
  )

  const onNudge = useCallback(
    (scope: NudgeScope) => {
      void mutateKeys(keysForScope(tripId, scope))
      // Someone may have removed us: the API answers 404/403 and we stop listening
      if (scope === 'members' || scope === 'trip' || scope === 'all') {
        fetch(`/api/trips/${tripId}`, { cache: 'no-store' })
          .then((r) => {
            if (r.status === 403 || r.status === 404) {
              removeOfflineTripForDevice(tripId)
              setAccessLost(true)
            }
          })
          .catch(() => {})
      }
    },
    [tripId]
  )

  const { status, payloads, setEditing } = useTripChannel({ tripId, userId, enabled: !accessLost, onNudge })
  const people = useMemo(() => resolvePresence(payloads, membersData?.members ?? [], userId), [payloads, membersData, userId])
  const editingByItem = useMemo(() => {
    const out: Record<string, string> = {}
    for (const p of people) if (p.editing && !p.isMe) out[p.editing] = p.name
    return out
  }, [people])

  const value = useMemo<TripLiveValue>(
    () => ({ status: accessLost ? 'paused' : status, people, editingByItem, setEditing, accessLost }),
    [status, people, editingByItem, setEditing, accessLost]
  )

  return (
    <Ctx.Provider value={value}>
      {accessLost && (
        <div role="alert" className="mx-auto mb-4 max-w-7xl rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          You no longer have access to this trip.{' '}
          <Link href="/trips" className="font-semibold underline">Back to my trips</Link>
        </div>
      )}
      {children}
    </Ctx.Provider>
  )
}

/** Small status pill plus who else is here. Renders nothing outside a provider. */
export function TripLiveBar() {
  const { status, people, accessLost } = useTripLive()
  if (accessLost) return null
  const others = people.filter((p) => !p.isMe)
  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px] print:hidden" aria-live="polite">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
          status === 'live' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
        }`}
        title={status === 'live' ? 'Changes by others appear automatically' : 'Live updates are paused; this page refreshes every 30 seconds'}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${status === 'live' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
        {status === 'live' ? 'Live' : status === 'connecting' ? 'Connecting…' : 'Live updates paused'}
      </span>
      {others.length > 0 && (
        <span className="text-[#77808C]">
          Also here: <span className="font-semibold text-[#14243A]">{others.map((p) => p.name).join(', ')}</span>
        </span>
      )}
    </div>
  )
}
