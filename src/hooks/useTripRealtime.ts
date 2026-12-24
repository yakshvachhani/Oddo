'use client'

import { useEffect, useState } from 'react'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'

export interface TripPresenceUser {
  userId: string
  displayName: string
  onlineAt: string
}

interface UseTripRealtimeOptions {
  tripId: string
  userId?: string
  displayName?: string
  onRemoteChange?: () => void
}

/**
 * Subscribes to Supabase Realtime Presence and Postgres changes for a trip,
 * enabling live collaborator indicators and automatic state refresh.
 */
export function useTripRealtime({
  tripId,
  userId,
  displayName = 'Traveler',
  onRemoteChange,
}: UseTripRealtimeOptions) {
  const [activeUsers, setActiveUsers] = useState<TripPresenceUser[]>([])
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (!tripId) return

    const supabase = createSupabaseBrowserClient()
    const channel = supabase.channel(`trip-room:${tripId}`, {
      config: {
        presence: {
          key: userId || 'anonymous',
        },
      },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<TripPresenceUser>()
        const users: TripPresenceUser[] = []
        Object.values(state).forEach((entries) => {
          entries.forEach((entry) => users.push(entry))
        })
        setActiveUsers(users)
      })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'itinerary_items',
        },
        () => {
          onRemoteChange?.()
        }
      )
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          setIsConnected(true)
          if (userId) {
            await channel.track({
              userId,
              displayName,
              onlineAt: new Date().toISOString(),
            })
          }
        }
      })

    return () => {
      setIsConnected(false)
      supabase.removeChannel(channel)
    }
  }, [tripId, userId, displayName, onRemoteChange])

  return {
    activeUsers,
    isConnected,
  }
}
