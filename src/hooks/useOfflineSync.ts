'use client'

import { useEffect, useRef, useCallback } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'
import {
  enqueueMutation,
  getPendingMutations,
  markMutationSynced,
  clearSyncedMutations,
} from '@/lib/offline/indexeddb'
import { camelToSnake } from '@/lib/utils/caseConvert'
import type { OfflineMutation, BoardElement, MutationType } from '@/types/board'
import { nanoid } from 'nanoid'

export function useOfflineSync(boardId: string) {
  const isOnlineRef = useRef(navigator.onLine)
  const isSyncingRef = useRef(false)

  // ── Flush pending mutations to Supabase ────────────────────────────────────
  const flush = useCallback(async () => {
    if (isSyncingRef.current) return
    isSyncingRef.current = true

    try {
      const pending = await getPendingMutations(boardId)
      if (pending.length === 0) return

      const supabase = getSupabaseClient()

      for (const mutation of pending) {
        try {
          if (mutation.mutationType === 'INSERT') {
            await supabase.from('elements').upsert(camelToSnake(mutation.payload))
          } else if (mutation.mutationType === 'UPDATE') {
            await supabase
              .from('elements')
              .update(camelToSnake(mutation.payload))
              .eq('id', mutation.elementId)
          } else if (mutation.mutationType === 'DELETE') {
            await supabase.from('elements').delete().eq('id', mutation.elementId)
          }
          await markMutationSynced(mutation.id)
        } catch (err) {
          console.error('[OfflineSync] Failed to sync mutation', mutation.id, err)
          // Stop on error — retry on next reconnect
          break
        }
      }

      await clearSyncedMutations(boardId)
    } finally {
      isSyncingRef.current = false
    }
  }, [boardId])

  // ── Listen for online/offline ──────────────────────────────────────────────
  useEffect(() => {
    const onOnline = () => {
      isOnlineRef.current = true
      flush()
    }
    const onOffline = () => {
      isOnlineRef.current = false
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    // Flush on mount in case there are pending mutations
    flush()
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [flush])

  // ── Mutation wrapper ───────────────────────────────────────────────────────
  const mutate = useCallback(
    async (
      type: MutationType,
      elementId: string,
      payload: Partial<BoardElement>
    ) => {
      const mutation: OfflineMutation = {
        id: nanoid(),
        boardId,
        mutationType: type,
        elementId,
        payload,
        timestamp: Date.now(),
        synced: false,
      }

      // Always queue to IDB first
      await enqueueMutation(mutation)

      // If online, flush immediately
      if (isOnlineRef.current) {
        await flush()
      }
    },
    [boardId, flush]
  )

  return { mutate, isOnline: isOnlineRef.current }
}
