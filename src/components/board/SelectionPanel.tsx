'use client'

import { useMemo } from 'react'
import { useBoardStore, getElementsArray } from '@/store/boardStore'
import { useHistoryStore } from '@/store/historyStore'
import { useOfflineSync } from '@/hooks/useOfflineSync'
import { STICKY_COLORS } from '@/lib/canvas/elementFactory'
import type { BoardElement } from '@/types/board'

interface SelectionPanelProps {
  boardId: string
  userId: string
}

const SHAPE_FILLS = ['#ffffff', '#fee2e2', '#fef3c7', '#dcfce7', '#dbeafe', '#f3e8ff', '#1c2a36']
const STROKE_COLORS = ['#1e293b', '#dd7a0f', '#3468f0', '#dc2626', '#16a34a']

export function SelectionPanel({ boardId, userId }: SelectionPanelProps) {
  const { elements, selectedIds, upsertElement, removeElement, deselectAll, selectElement } =
    useBoardStore()
  const { push } = useHistoryStore()
  const { mutate } = useOfflineSync(boardId)

  const selected: BoardElement[] = useMemo(
    () => Array.from(selectedIds).map((id) => elements.get(id)).filter(Boolean) as BoardElement[],
    [selectedIds, elements]
  )

  if (selected.length === 0) return null

  const singleType = selected.every((el) => el.type === selected[0].type) ? selected[0].type : null

  const patchContent = (patch: Record<string, any>) => {
    selected.forEach((el) => {
      const prevContent = { ...(el as any).content }
      const nextContent = { ...prevContent, ...patch }
      const updated = { ...el, content: nextContent, updatedBy: userId, updatedAt: new Date().toISOString() }
      upsertElement(updated as BoardElement)
      mutate('UPDATE', el.id, { content: nextContent })
      push({
        type: 'UPDATE',
        elementId: el.id,
        forward: { content: nextContent },
        inverse: { content: prevContent },
        timestamp: Date.now(),
      })
    })
  }

  const handleDelete = () => {
    selected.forEach((el) => {
      removeElement(el.id)
      mutate('DELETE', el.id, el)
      push({ type: 'DELETE', elementId: el.id, forward: null, inverse: el, timestamp: Date.now() })
    })
    deselectAll()
  }

  const handleDuplicate = () => {
    const elementsArray = getElementsArray({ elements } as any)
    let nextZ = elementsArray.length
    const newIds: string[] = []
    selected.forEach((el) => {
      const clone: BoardElement = {
        ...el,
        id: crypto.randomUUID(),
        x: el.x + 24,
        y: el.y + 24,
        zIndex: nextZ++,
        createdBy: userId,
        updatedBy: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
      }
      upsertElement(clone)
      mutate('INSERT', clone.id, clone)
      push({ type: 'CREATE', elementId: clone.id, forward: clone, inverse: null, timestamp: Date.now() })
      newIds.push(clone.id)
    })
    deselectAll()
    newIds.forEach((id, i) => selectElement(id, i > 0))
  }

  const handleReorder = (direction: 'front' | 'back') => {
    const elementsArray = getElementsArray({ elements } as any)
    const maxZ = elementsArray.reduce((m, e) => Math.max(m, e.zIndex), 0)
    const minZ = elementsArray.reduce((m, e) => Math.min(m, e.zIndex), 0)
    selected.forEach((el, i) => {
      const zIndex = direction === 'front' ? maxZ + 1 + i : minZ - 1 - i
      const updated = { ...el, zIndex, updatedBy: userId, updatedAt: new Date().toISOString() }
      upsertElement(updated as BoardElement)
      mutate('UPDATE', el.id, { zIndex })
      push({
        type: 'UPDATE',
        elementId: el.id,
        forward: { zIndex },
        inverse: { zIndex: el.zIndex },
        timestamp: Date.now(),
      })
    })
  }

  const swatchButton = (color: string, active: boolean, onClick: () => void, key: string) => (
    <button
      key={key}
      onClick={onClick}
      className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 flex-shrink-0 ${
        active ? 'border-cobalt-500 scale-110' : 'border-white'
      }`}
      style={{ background: color, boxShadow: '0 0 0 1px rgba(13,21,28,0.15)' }}
      aria-label={`Color ${color}`}
    />
  )

  return (
    <div
      className="
        fixed z-30 bg-white rounded-2xl shadow-toolbar border border-ink-100
        px-3 py-2.5 flex items-center gap-3
        left-1/2 -translate-x-1/2
        bottom-[100px] sm:bottom-4 sm:left-auto sm:right-3 sm:translate-x-0
        sm:flex-col sm:items-stretch sm:gap-2.5 sm:px-2.5 sm:py-3 sm:max-w-[180px]
        max-w-[92vw] overflow-x-auto sm:overflow-visible
      "
    >
      {/* Fill / sticky color */}
      {singleType === 'sticky' && (
        <div className="flex sm:flex-wrap items-center gap-1.5">
          {STICKY_COLORS.map((c) =>
            swatchButton(c, (selected[0] as any).content.color === c, () => patchContent({ color: c }), c)
          )}
        </div>
      )}

      {(singleType === 'rect' || singleType === 'circle') && (
        <div className="flex sm:flex-wrap items-center gap-1.5">
          {SHAPE_FILLS.map((c) =>
            swatchButton(c, (selected[0] as any).content.fill === c, () => patchContent({ fill: c }), c)
          )}
        </div>
      )}

      {(singleType === 'text' || singleType === 'freehand') && (
        <div className="flex sm:flex-wrap items-center gap-1.5">
          {STROKE_COLORS.map((c) =>
            swatchButton(
              c,
              (selected[0] as any).content[singleType === 'text' ? 'fill' : 'stroke'] === c,
              () => patchContent(singleType === 'text' ? { fill: c } : { stroke: c }),
              c
            )
          )}
        </div>
      )}

      {singleType === 'text' && selected.length === 1 && (
        <div className="flex items-center gap-1 sm:border-t sm:border-ink-100 sm:pt-2.5">
          <button
            onClick={() =>
              patchContent({ fontSize: Math.max(10, ((selected[0] as any).content.fontSize ?? 16) - 2) })
            }
            className="w-6 h-6 rounded-md text-ink-600 hover:bg-ink-50 text-xs font-bold flex items-center justify-center"
            aria-label="Decrease font size"
          >
            A-
          </button>
          <span className="text-[11px] text-ink-400 w-7 text-center font-mono">
            {(selected[0] as any).content.fontSize ?? 16}
          </span>
          <button
            onClick={() =>
              patchContent({ fontSize: Math.min(96, ((selected[0] as any).content.fontSize ?? 16) + 2) })
            }
            className="w-6 h-6 rounded-md text-ink-600 hover:bg-ink-50 text-xs font-bold flex items-center justify-center"
            aria-label="Increase font size"
          >
            A+
          </button>
          <button
            onClick={() => patchContent({ bold: !(selected[0] as any).content.bold })}
            className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center ${
              (selected[0] as any).content.bold ? 'bg-indigo-100 text-indigo-700' : 'text-ink-600 hover:bg-ink-50'
            }`}
            aria-label="Toggle bold"
          >
            B
          </button>
        </div>
      )}

      <div className="w-px h-6 sm:w-full sm:h-px bg-ink-100 flex-shrink-0 sm:hidden md:hidden" />

      {/* Actions — always available */}
      <div className="flex sm:flex-col items-center gap-1 sm:border-t sm:border-ink-100 sm:pt-2.5">
        <button
          onClick={handleDuplicate}
          className="w-7 h-7 rounded-md text-ink-600 hover:bg-ink-50 flex items-center justify-center flex-shrink-0"
          aria-label="Duplicate"
          title="Duplicate (Ctrl/Cmd+D)"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
            <path d="M3.5 10.5V4a1 1 0 0 1 1-1h6.5" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
        <button
          onClick={() => handleReorder('front')}
          className="w-7 h-7 rounded-md text-ink-600 hover:bg-ink-50 flex items-center justify-center flex-shrink-0"
          aria-label="Bring to front"
          title="Bring to front"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <rect x="6" y="2" width="8" height="8" rx="1.3" fill="currentColor" opacity="0.35" />
            <rect x="2" y="6" width="8" height="8" rx="1.3" fill="currentColor" />
          </svg>
        </button>
        <button
          onClick={() => handleReorder('back')}
          className="w-7 h-7 rounded-md text-ink-600 hover:bg-ink-50 flex items-center justify-center flex-shrink-0"
          aria-label="Send to back"
          title="Send to back"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <rect x="2" y="6" width="8" height="8" rx="1.3" fill="currentColor" opacity="0.35" />
            <rect x="6" y="2" width="8" height="8" rx="1.3" fill="currentColor" />
          </svg>
        </button>
        <button
          onClick={handleDelete}
          className="w-7 h-7 rounded-md text-red-500 hover:bg-red-50 flex items-center justify-center flex-shrink-0"
          aria-label="Delete"
          title="Delete (Del)"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path
              d="M3 4.5h10M6.5 4.5V3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1.5M4.5 4.5l.6 8.4a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.4"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}
