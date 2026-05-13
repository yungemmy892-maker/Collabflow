import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { subscribeWithSelector } from 'zustand/middleware'
import { enableMapSet } from 'immer'
import type { BoardElement, ToolType, ViewState } from '@/types/board'

enableMapSet()
interface BoardStore {
  // ── Elements ────────────────────────────────────────────────────────────────
  elements: Map<string, BoardElement>
  setElements: (elements: BoardElement[]) => void
  upsertElement: (element: BoardElement) => void
  removeElement: (id: string) => void

  // ── Selection ───────────────────────────────────────────────────────────────
  selectedIds: Set<string>
  selectElement: (id: string, multi?: boolean) => void
  deselectAll: () => void
  setSelectedIds: (ids: string[]) => void

  // ── Active Tool ─────────────────────────────────────────────────────────────
  activeTool: ToolType
  setActiveTool: (tool: ToolType) => void

  // ── Viewport ────────────────────────────────────────────────────────────────
  view: ViewState
  setView: (view: Partial<ViewState>) => void
  resetView: () => void

  // ── Drawing state (freehand) ─────────────────────────────────────────────────
  isDrawing: boolean
  setIsDrawing: (v: boolean) => void
  currentDrawPoints: number[]
  setCurrentDrawPoints: (pts: number[]) => void
  appendDrawPoint: (x: number, y: number) => void

  // ── UI state ─────────────────────────────────────────────────────────────────
  editingElementId: string | null
  setEditingElementId: (id: string | null) => void
}

const DEFAULT_VIEW: ViewState = { x: 0, y: 0, scale: 1 }

export const useBoardStore = create<BoardStore>()(
  subscribeWithSelector(
    immer((set) => ({
      // Elements
      elements: new Map(),
      setElements: (elements) =>
        set((state) => {
          state.elements = new Map(elements.map((el) => [el.id, el]))
        }),
      upsertElement: (element) =>
        set((state) => {
          state.elements.set(element.id, element)
        }),
      removeElement: (id) =>
        set((state) => {
          state.elements.delete(id)
          state.selectedIds.delete(id)
        }),

      // Selection
      selectedIds: new Set(),
      selectElement: (id, multi = false) =>
        set((state) => {
          if (multi) {
            if (state.selectedIds.has(id)) {
              state.selectedIds.delete(id)
            } else {
              state.selectedIds.add(id)
            }
          } else {
            state.selectedIds = new Set([id])
          }
        }),
      deselectAll: () =>
        set((state) => {
          state.selectedIds = new Set()
        }),
      setSelectedIds: (ids) =>
        set((state) => {
          state.selectedIds = new Set(ids)
        }),

      // Tool
      activeTool: 'select',
      setActiveTool: (tool) =>
        set((state) => {
          state.activeTool = tool
          state.selectedIds = new Set()
          state.isDrawing = false
          state.currentDrawPoints = []
        }),

      // Viewport
      view: DEFAULT_VIEW,
      setView: (partial) =>
        set((state) => {
          Object.assign(state.view, partial)
        }),
      resetView: () =>
        set((state) => {
          state.view = { ...DEFAULT_VIEW }
        }),

      // Drawing
      isDrawing: false,
      setIsDrawing: (v) => set((state) => { state.isDrawing = v }),
      currentDrawPoints: [],
      setCurrentDrawPoints: (pts) => set((state) => { state.currentDrawPoints = pts }),
      appendDrawPoint: (x, y) =>
        set((state) => {
          state.currentDrawPoints.push(x, y)
        }),

      // UI
      editingElementId: null,
      setEditingElementId: (id) => set((state) => { state.editingElementId = id }),
    }))
  )
)

// Derived selectors (use outside store for perf)
export const getElementsArray = (state: BoardStore) =>
  Array.from(state.elements.values()).sort((a, b) => a.zIndex - b.zIndex)
