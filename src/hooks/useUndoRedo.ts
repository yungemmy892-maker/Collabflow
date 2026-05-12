'use client'

import { useCallback, useEffect } from 'react'
import { useHistoryStore } from '@/store/historyStore'
import { useBoardStore } from '@/store/boardStore'
import { getSupabaseClient } from '@/lib/supabase/client'
import { camelToSnake } from '@/lib/utils/caseConvert'
import type { BoardElement, HistoryAction } from '@/types/board'

export function useUndoRedo() {
  const { undo, redo, canUndo, canRedo } = useHistoryStore()
  const { upsertElement, removeElement, elements } = useBoardStore()

  const applyAction = useCallback(
    async (action: HistoryAction, direction: 'undo' | 'redo') => {
      const supabase = getSupabaseClient()
      const patch = direction === 'undo' ? action.inverse : action.forward

      if (!patch) {
        // undo CREATE = delete; redo DELETE = delete
        removeElement(action.elementId)
        await supabase.from('elements').delete().eq('id', action.elementId)
        return
      }

      if (action.type === 'CREATE' && direction === 'redo') {
        // Re-insert
        await supabase.from('elements').insert(camelToSnake(patch))
      } else if (action.type === 'DELETE' && direction === 'undo') {
        // Restore
        await supabase.from('elements').insert(camelToSnake(patch))
      } else {
        // UPDATE — merge with current element
        const current = elements.get(action.elementId)
        if (!current) return
        const updated = { ...current, ...patch } as BoardElement
        upsertElement(updated)
        await supabase
          .from('elements')
          .update(camelToSnake(patch))
          .eq('id', action.elementId)
      }
    },
    [elements, upsertElement, removeElement]
  )

  const handleUndo = useCallback(async () => {
    const action = undo()
    if (action) await applyAction(action, 'undo')
  }, [undo, applyAction])

  const handleRedo = useCallback(async () => {
    const action = redo()
    if (action) await applyAction(action, 'redo')
  }, [redo, applyAction])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isMac = navigator.platform.includes('Mac')
      const mod = isMac ? e.metaKey : e.ctrlKey
      if (!mod) return

      if (e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        handleUndo()
      } else if ((e.key === 'z' && e.shiftKey) || e.key === 'y') {
        e.preventDefault()
        handleRedo()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handleUndo, handleRedo])

  return { handleUndo, handleRedo, canUndo, canRedo }
}
