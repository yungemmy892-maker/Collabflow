'use client'

import { useEffect, useRef, useCallback } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'
import { useBoardStore } from '@/store/boardStore'
import { cacheElement, removeCachedElement, getCachedElements, cacheElements } from '@/lib/offline/indexeddb'
import { snakeToCamel } from '@/lib/utils/caseConvert'
import type { BoardElement } from '@/types/board'
import type { RealtimeChannel } from '@supabase/supabase-js'

export function useRealtimeBoard(boardId: string) {
  const channelRef = useRef<RealtimeChannel | null>(null)
  const { setElements, upsertElement, removeElement } = useBoardStore()

  // ── Initial load ───────────────────────────────────────────────────────────
  const loadElements = useCallback(async () => {
    const supabase = getSupabaseClient()

    // Try to load from DB first
    const { data, error } = await supabase
      .from('elements')
      .select('*')
      .eq('board_id', boardId)
      .order('z_index', { ascending: true })

    if (error) {
      console.warn('[Realtime] Failed to load from Supabase, using cache', error)
      // Fallback to IndexedDB cache
      const cached = await getCachedElements(boardId)
      setElements(cached)
      return
    }

    const elements = (data ?? []).map((row) => snakeToCamel(row) as unknown as BoardElement)
    setElements(elements)
    // Update cache
    await cacheElements(boardId, elements)
  }, [boardId, setElements])

  // ── Subscribe ──────────────────────────────────────────────────────────────
  useEffect(() => {
    loadElements()

    const supabase = getSupabaseClient()

    const channel = supabase
      .channel(`board:${boardId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'elements',
          filter: `board_id=eq.${boardId}`,
        },
        (payload) => {
          const element = snakeToCamel(payload.new) as unknown as BoardElement
          upsertElement(element)
          cacheElement(element)
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'elements',
          filter: `board_id=eq.${boardId}`,
        },
        (payload) => {
          const element = snakeToCamel(payload.new) as unknown as BoardElement
          upsertElement(element)
          cacheElement(element)
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'elements',
          filter: `board_id=eq.${boardId}`,
        },
        (payload) => {
          const id = payload.old.id as string
          removeElement(id)
          removeCachedElement(id)
        }
      )
      .subscribe()

    channelRef.current = channel

    return () => {
      supabase.removeChannel(channel)
    }
  }, [boardId, loadElements, upsertElement, removeElement])

  return { reload: loadElements }
}
