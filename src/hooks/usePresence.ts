'use client'

import { useEffect, useRef, useCallback } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'
import { usePresenceStore } from '@/store/presenceStore'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { CursorState } from '@/types/board'

const CURSOR_THROTTLE_MS = 50

export function usePresence(boardId: string) {
  const channelRef = useRef<RealtimeChannel | null>(null)
  const lastBroadcast = useRef(0)
  const { myUserId, myColor, myDisplayName, setCursor, removeCursor, clearCursors } =
    usePresenceStore()

  useEffect(() => {
    if (!myUserId) return

    const supabase = getSupabaseClient()
    const channel = supabase.channel(`presence:${boardId}`, {
      config: { presence: { key: myUserId } },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<CursorState>()
        for (const [userId, presences] of Object.entries(state)) {
          if (userId === myUserId) continue
          const latest = presences[presences.length - 1]
          if (latest) setCursor(userId, latest)
        }
      })
      .on('presence', { event: 'leave' }, ({ key }) => {
        removeCursor(key)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            userId: myUserId,
            displayName: myDisplayName ?? 'Anonymous',
            color: myColor ?? '#2563eb',
            x: 0,
            y: 0,
            tool: 'select',
          } satisfies CursorState)
        }
      })

    channelRef.current = channel

    return () => {
      clearCursors()
      supabase.removeChannel(channel)
    }
  }, [boardId, myUserId, myColor, myDisplayName, setCursor, removeCursor, clearCursors])

  // Throttled cursor broadcast
  const broadcastCursor = useCallback(
    (x: number, y: number, tool: string, selectedElementId?: string) => {
      const now = Date.now()
      if (now - lastBroadcast.current < CURSOR_THROTTLE_MS) return
      lastBroadcast.current = now

      channelRef.current?.track({
        userId: myUserId,
        displayName: myDisplayName ?? 'Anonymous',
        color: myColor ?? '#2563eb',
        x,
        y,
        tool,
        selectedElementId,
      } as CursorState)
    },
    [myUserId, myDisplayName, myColor]
  )

  return { broadcastCursor }
}
