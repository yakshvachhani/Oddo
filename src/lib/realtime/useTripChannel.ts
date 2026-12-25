'use client'

// ============================================================
// Joins the trip's PRIVATE realtime channel ('trip:<tripId>').
//  - Receives contentless "something changed" nudges from our server.
//  - Announces presence as { userId, editing? } only. Browsers never broadcast.
//  - Realtime being down, blocked or slow is fine: status becomes 'paused' and
//    the page polls every 30 s (while visible) until the channel is back.
//  - Leaves the channel after 5 minutes in a hidden tab to save connections
//    (free plan: 200 concurrent), and rejoins when the tab is visible again.
// ============================================================

import { useCallback, useEffect, useRef, useState } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { readPresencePayloads, type PresencePayload } from '@/lib/realtime/presence'

export type NudgeScope = 'all' | 'trip' | 'itinerary' | 'budget' | 'bookings' | 'members' | 'packing' | 'journal'
export type ChannelStatus = 'connecting' | 'live' | 'paused'

const KNOWN_SCOPES = new Set<string>(['trip', 'itinerary', 'budget', 'bookings', 'members', 'packing', 'journal'])
export const IDLE_LEAVE_MS = 5 * 60 * 1000
export const POLL_MS = 30_000

interface Options {
  tripId: string
  userId: string | null
  /** false once access is lost, so we stop reconnecting */
  enabled: boolean
  onNudge: (scope: NudgeScope) => void
}

export function useTripChannel({ tripId, userId, enabled, onNudge }: Options) {
  const [status, setStatus] = useState<ChannelStatus>('connecting')
  const [payloads, setPayloads] = useState<PresencePayload[]>([])
  const [visibleForLong, setVisibleForLong] = useState(true)

  const onNudgeRef = useRef(onNudge)
  useEffect(() => {
    onNudgeRef.current = onNudge
  })
  const channelRef = useRef<RealtimeChannel | null>(null)
  const editingRef = useRef<string | null>(null)

  // Leave after 5 minutes hidden, come back when the tab is shown again
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onVisibility = () => {
      if (document.hidden) timer = setTimeout(() => setVisibleForLong(false), IDLE_LEAVE_MS)
      else {
        if (timer) clearTimeout(timer)
        setVisibleForLong(true)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      if (timer) clearTimeout(timer)
    }
  }, [])

  const isReady = Boolean(tripId && userId && enabled && visibleForLong)
  const effectiveStatus: ChannelStatus = isReady ? status : 'paused'

  useEffect(() => {
    if (!isReady || !userId) return
    let cancelled = false
    const supabase = createSupabaseBrowserClient()
    const channel = supabase.channel(`trip:${tripId}`, {
      config: { private: true, broadcast: { self: false }, presence: { key: crypto.randomUUID() } },
    })
    channelRef.current = channel

    channel
      .on('broadcast', { event: 'changed' }, ({ payload }) => {
        const scope = (payload as { scope?: unknown } | null)?.scope
        if (typeof scope === 'string' && KNOWN_SCOPES.has(scope)) onNudgeRef.current(scope as NudgeScope)
      })
      .on('presence', { event: 'sync' }, () => {
        setPayloads(readPresencePayloads(channel.presenceState() as Record<string, unknown[]>))
      })

    void (async () => {
      try {
        await Promise.resolve()
        if (cancelled) return
        setStatus('connecting')
        await supabase.realtime.setAuth() // private channels need the signed-in user's token
        if (cancelled) return
        channel.subscribe(async (s) => {
          if (cancelled) return
          if (s === 'SUBSCRIBED') {
            setStatus('live')
            await channel.track({ userId, editing: editingRef.current } satisfies PresencePayload)
            onNudgeRef.current('all') // catch up on anything missed while not connected
          } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') {
            setStatus('paused')
          }
        })
      } catch {
        if (!cancelled) setStatus('paused')
      }
    })()

    return () => {
      cancelled = true
      channelRef.current = null
      void supabase.removeChannel(channel)
      setPayloads([])
    }
  }, [isReady, tripId, userId])

  // Realtime unavailable: fall back to refreshing every 30 s while the tab is visible
  useEffect(() => {
    if (effectiveStatus === 'live' || !enabled) return
    const id = setInterval(() => {
      if (!document.hidden) onNudgeRef.current('all')
    }, POLL_MS)
    return () => clearInterval(id)
  }, [effectiveStatus, enabled])

  /** Tell others which item I'm editing (informational only; it never blocks saving). */
  const setEditing = useCallback(
    (itemId: string | null) => {
      editingRef.current = itemId
      if (userId && channelRef.current && effectiveStatus === 'live') {
        void channelRef.current.track({ userId, editing: itemId } satisfies PresencePayload)
      }
    },
    [userId, effectiveStatus]
  )

  return { status: effectiveStatus, payloads, setEditing }
}
