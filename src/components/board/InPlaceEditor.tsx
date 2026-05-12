'use client'

import React, { useEffect, useRef, useCallback } from 'react'
import { useBoardStore } from '@/store/boardStore'
import { useHistoryStore } from '@/store/historyStore'
import { useOfflineSync } from '@/hooks/useOfflineSync'
import type { BoardElement, StickyNote, TextElement, ViewState } from '@/types/board'

interface InPlaceEditorProps {
  boardId: string
  view: ViewState
}

/**
 * Renders a floating <textarea> positioned over the element being edited.
 * Triggered when editingElementId is set in the board store.
 */
export function InPlaceEditor({ boardId, view }: InPlaceEditorProps) {
  const { elements, editingElementId, setEditingElementId, upsertElement } = useBoardStore()
  const { push } = useHistoryStore()
  const { mutate } = useOfflineSync(boardId)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const element = editingElementId ? elements.get(editingElementId) : null

  // Focus the textarea when it becomes visible
  useEffect(() => {
    if (element && textareaRef.current) {
      textareaRef.current.focus()
      textareaRef.current.select()
    }
  }, [element])

  const commit = useCallback(
    (newText: string) => {
      if (!element) return
      if (element.type !== 'sticky' && element.type !== 'text') return

      const prevContent = element.content
      const updated = {
        ...element,
        content: { ...element.content, text: newText },
        updatedAt: new Date().toISOString(),
      }

      upsertElement(updated as typeof element)
      mutate('UPDATE', element.id, { content: updated.content } as Partial<BoardElement>)
      push({
        type: 'UPDATE',
        elementId: element.id,
        forward: { content: updated.content } as Partial<BoardElement>,
        inverse: { content: prevContent } as Partial<BoardElement>,
        timestamp: Date.now(),
      })
      setEditingElementId(null)
    },
    [element, upsertElement, mutate, push, setEditingElementId]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Escape') {
        setEditingElementId(null)
        return
      }
      // Shift+Enter = newline, plain Enter = commit (for text labels)
      if (e.key === 'Enter' && !e.shiftKey && element?.type === 'text') {
        e.preventDefault()
        commit(e.currentTarget.value)
      }
    },
    [element, commit, setEditingElementId]
  )

  if (!element || (element.type !== 'sticky' && element.type !== 'text')) return null

  // Convert canvas coords → screen coords
  const screenX = element.x * view.scale + view.x
  const screenY = element.y * view.scale + view.y
  const scaledW = (element.width ?? 200) * view.scale
  const scaledH = (element.height ?? 200) * view.scale

  const isSticky = element.type === 'sticky'
  const sticky = element as StickyNote
  const textEl = element as TextElement

  const bgColor = isSticky ? sticky.content.color : 'transparent'
  const fontSize = isSticky
    ? sticky.content.fontSize * view.scale
    : textEl.content.fontSize * view.scale
  const currentText = isSticky ? sticky.content.text : textEl.content.text

  return (
    <div
      className="absolute z-50 pointer-events-none"
      style={{ left: screenX, top: screenY, width: scaledW, height: scaledH }}
    >
      <textarea
        ref={textareaRef}
        defaultValue={currentText}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={handleKeyDown}
        className="pointer-events-auto w-full h-full resize-none border-none outline-none p-3 rounded-[4px]"
        style={{
          background: bgColor,
          fontSize,
          fontFamily: isSticky ? 'inherit' : textEl.content.fontFamily,
          color: isSticky ? '#1e293b' : textEl.content.fill,
          fontWeight: !isSticky && textEl.content.bold ? 'bold' : 'normal',
          fontStyle: !isSticky && textEl.content.italic ? 'italic' : 'normal',
          lineHeight: 1.5,
          boxShadow: isSticky
            ? '0 2px 8px rgba(0,0,0,0.15), 0 0 0 2px #6366f1'
            : '0 0 0 2px #6366f1',
          borderRadius: 4,
        }}
        spellCheck={false}
      />
    </div>
  )
}
