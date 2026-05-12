import { create } from 'zustand'
import type { CursorState } from '@/types/board'

interface PresenceStore {
  // Remote users' cursor states
  cursors: Map<string, CursorState>
  setCursor: (userId: string, state: CursorState) => void
  removeCursor: (userId: string) => void
  clearCursors: () => void

  // My own user info (populated on mount)
  myUserId: string | null
  myColor: string | null
  myDisplayName: string | null
  setMyInfo: (userId: string, color: string, displayName: string) => void
}

export const usePresenceStore = create<PresenceStore>((set) => ({
  cursors: new Map(),
  setCursor: (userId, state) =>
    set((s) => {
      const next = new Map(s.cursors)
      next.set(userId, state)
      return { cursors: next }
    }),
  removeCursor: (userId) =>
    set((s) => {
      const next = new Map(s.cursors)
      next.delete(userId)
      return { cursors: next }
    }),
  clearCursors: () => set({ cursors: new Map() }),

  myUserId: null,
  myColor: null,
  myDisplayName: null,
  setMyInfo: (userId, color, displayName) =>
    set({ myUserId: userId, myColor: color, myDisplayName: displayName }),
}))
