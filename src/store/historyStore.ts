import { create } from 'zustand'
import type { HistoryAction } from '@/types/board'

const MAX_HISTORY = 100

interface HistoryStore {
  undoStack: HistoryAction[]
  redoStack: HistoryAction[]

  push: (action: HistoryAction) => void
  undo: () => HistoryAction | undefined
  redo: () => HistoryAction | undefined
  clear: () => void

  canUndo: boolean
  canRedo: boolean
}

export const useHistoryStore = create<HistoryStore>((set, get) => ({
  undoStack: [],
  redoStack: [],
  canUndo: false,
  canRedo: false,

  push: (action) =>
    set((s) => {
      const undoStack = [...s.undoStack, action].slice(-MAX_HISTORY)
      return { undoStack, redoStack: [], canUndo: true, canRedo: false }
    }),

  undo: () => {
    const { undoStack, redoStack } = get()
    if (undoStack.length === 0) return undefined
    const action = undoStack[undoStack.length - 1]
    set({
      undoStack: undoStack.slice(0, -1),
      redoStack: [...redoStack, action],
      canUndo: undoStack.length > 1,
      canRedo: true,
    })
    return action
  },

  redo: () => {
    const { undoStack, redoStack } = get()
    if (redoStack.length === 0) return undefined
    const action = redoStack[redoStack.length - 1]
    set({
      redoStack: redoStack.slice(0, -1),
      undoStack: [...undoStack, action],
      canUndo: true,
      canRedo: redoStack.length > 1,
    })
    return action
  },

  clear: () =>
    set({ undoStack: [], redoStack: [], canUndo: false, canRedo: false }),
}))
