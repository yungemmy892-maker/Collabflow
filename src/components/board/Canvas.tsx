'use client'

import React, { useRef, useCallback, useEffect, useState } from 'react'
import { Stage, Layer } from 'react-konva'
import type Konva from 'konva'
import { useBoardStore, getElementsArray } from '@/store/boardStore'
import { usePresenceStore } from '@/store/presenceStore'
import { useHistoryStore } from '@/store/historyStore'
import { usePresence } from '@/hooks/usePresence'
import { useOfflineSync } from '@/hooks/useOfflineSync'
import { useImageUpload } from '@/hooks/useImageUpload'
import { createElement } from '@/lib/canvas/elementFactory'
import { ElementRenderer } from './ElementRenderer'
import { CursorOverlay } from './CursorOverlay'
import { InPlaceEditor } from './InPlaceEditor'
import { SelectionTransformer } from './SelectionTransformer'
import { Minimap } from './Minimap'
import { SelectionPanel } from './SelectionPanel'
import type { BoardElement } from '@/types/board'

interface CanvasProps {
  boardId: string
  userId: string
}

const MIN_SCALE = 0.05
const MAX_SCALE = 8
const ZOOM_FACTOR = 1.12

export function Canvas({ boardId, userId }: CanvasProps) {
  const stageRef = useRef<Konva.Stage>(null)

  const {
    elements,
    selectedIds,
    activeTool,
    view,
    setView,
    selectElement,
    deselectAll,
    upsertElement,
    removeElement,
    isDrawing,
    setIsDrawing,
    appendDrawPoint,
    setCurrentDrawPoints,
    currentDrawPoints,
    editingElementId,
    setEditingElementId,
  } = useBoardStore()

  const { myColor } = usePresenceStore()
  const { broadcastCursor } = usePresence(boardId)
  const { mutate } = useOfflineSync(boardId)
  const { push } = useHistoryStore()
  const { openFilePicker } = useImageUpload({ boardId, userId })

  const elementsArray = getElementsArray({ elements } as any)
  const nextZIndex = elementsArray.length

  const [stageSize, setStageSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  })

  useEffect(() => {
    const onResize = () =>
      setStageSize({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Trigger image upload when tool is 'image'
  useEffect(() => {
    if (activeTool === 'image') {
      openFilePicker()
    }
  }, [activeTool]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Zoom via scroll wheel ─────────────────────────────────────────────────
  const handleWheel = useCallback(
    (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault()
      const stage = stageRef.current
      if (!stage) return

      const oldScale = view.scale
      const pointer = stage.getPointerPosition()!
      const mousePointTo = {
        x: (pointer.x - view.x) / oldScale,
        y: (pointer.y - view.y) / oldScale,
      }

      const direction = e.evt.deltaY > 0 ? -1 : 1
      const newScale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, oldScale * (direction > 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR))
      )

      setView({
        scale: newScale,
        x: pointer.x - mousePointTo.x * newScale,
        y: pointer.y - mousePointTo.y * newScale,
      })
    },
    [view, setView]
  )

  // ── Pan state ──────────────────────────────────────────────────────────────
  const isPanning = useRef(false)
  const panStart = useRef({ x: 0, y: 0 })
  // Space-bar pan override
  const spaceDown = useRef(false)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) spaceDown.current = true
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') spaceDown.current = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  // ── Mouse Down ────────────────────────────────────────────────────────────
  const handleStageMouseDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      const stage = stageRef.current
      if (!stage) return
      const pos = stage.getPointerPosition()!
      const canvasX = (pos.x - view.x) / view.scale
      const canvasY = (pos.y - view.y) / view.scale

      // Pan tool or space-bar held
      if (activeTool === 'pan' || spaceDown.current) {
        isPanning.current = true
        panStart.current = { x: pos.x - view.x, y: pos.y - view.y }
        return
      }

      // Only act on bare stage clicks (not element clicks)
      if (e.target !== stage) return

      deselectAll()

      if (activeTool === 'freehand') {
        setIsDrawing(true)
        setCurrentDrawPoints([canvasX, canvasY])
        return
      }

      if (['sticky', 'rect', 'circle', 'text'].includes(activeTool)) {
        const el = createElement(activeTool as any, {
          x: canvasX - 80,
          y: canvasY - 50,
          boardId,
          userId,
          zIndex: nextZIndex,
        })
        upsertElement(el)
        mutate('INSERT', el.id, el)
        push({
          type: 'CREATE',
          elementId: el.id,
          forward: el,
          inverse: null,
          timestamp: Date.now(),
        })
        selectElement(el.id)
        // Auto-enter edit mode for sticky and text
        if (el.type === 'sticky' || el.type === 'text') {
          setEditingElementId(el.id)
        }
      }
    },
    [
      activeTool, view, boardId, userId, nextZIndex,
      deselectAll, setIsDrawing, setCurrentDrawPoints,
      upsertElement, mutate, push, selectElement, setEditingElementId,
    ]
  )

  // ── Mouse Move ────────────────────────────────────────────────────────────
  const handleStageMouseMove = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      const stage = stageRef.current
      if (!stage) return
      const pos = stage.getPointerPosition()!
      const canvasX = (pos.x - view.x) / view.scale
      const canvasY = (pos.y - view.y) / view.scale

      broadcastCursor(canvasX, canvasY, activeTool)

      if (isPanning.current) {
        setView({ x: pos.x - panStart.current.x, y: pos.y - panStart.current.y })
        return
      }

      if (isDrawing && activeTool === 'freehand') {
        appendDrawPoint(canvasX, canvasY)
      }
    },
    [view, activeTool, isDrawing, broadcastCursor, setView, appendDrawPoint]
  )

  // ── Mouse Up ──────────────────────────────────────────────────────────────
  const handleStageMouseUp = useCallback(async () => {
    if (isPanning.current) {
      isPanning.current = false
      return
    }

    if (isDrawing && activeTool === 'freehand' && currentDrawPoints.length >= 4) {
      const el = createElement('freehand', {
        x: 0,
        y: 0,
        boardId,
        userId,
        zIndex: nextZIndex,
      })
      const freehandEl = {
        ...el,
        type: 'freehand' as const,
        content: {
          ...(el as any).content,
          points: [...currentDrawPoints],
        },
      } as BoardElement
      upsertElement(freehandEl)
      mutate('INSERT', freehandEl.id, freehandEl)
      push({
        type: 'CREATE',
        elementId: freehandEl.id,
        forward: freehandEl,
        inverse: null,
        timestamp: Date.now(),
      })
    }
    setIsDrawing(false)
    setCurrentDrawPoints([])
  }, [
    isDrawing, activeTool, currentDrawPoints, boardId, userId, nextZIndex,
    upsertElement, mutate, push, setIsDrawing, setCurrentDrawPoints,
  ])

  // ── Element drag end ──────────────────────────────────────────────────────
  const handleElementDragEnd = useCallback(
    async (elementId: string, x: number, y: number) => {
      const el = elements.get(elementId)
      if (!el) return
      const prev = { x: el.x, y: el.y }
      const updated = { ...el, x, y, updatedAt: new Date().toISOString() }
      upsertElement(updated as typeof el)
      mutate('UPDATE', elementId, { x, y })
      push({
        type: 'UPDATE',
        elementId,
        forward: { x, y },
        inverse: prev,
        timestamp: Date.now(),
      })
    },
    [elements, upsertElement, mutate, push]
  )

  // ── Double-click to edit ───────────────────────────────────────────────────
  const handleElementDblClick = useCallback(
    (id: string) => {
      const el = elements.get(id)
      if (!el) return
      if (el.type === 'sticky' || el.type === 'text') {
        setEditingElementId(id)
      }
    },
    [elements, setEditingElementId]
  )

  // ── Delete selected ───────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return
      if (editingElementId) return
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      selectedIds.forEach((id) => {
        const el = elements.get(id)
        if (!el) return
        removeElement(id)
        mutate('DELETE', id, el)
        push({
          type: 'DELETE',
          elementId: id,
          forward: null,
          inverse: el,
          timestamp: Date.now(),
        })
      })
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [selectedIds, elements, editingElementId, removeElement, mutate, push])

  // ── Erase a single element (eraser tool) ────────────────────────────────
  const eraseElement = useCallback(
    (id: string) => {
      const el = elements.get(id)
      if (!el) return
      removeElement(id)
      mutate('DELETE', id, el)
      push({ type: 'DELETE', elementId: id, forward: null, inverse: el, timestamp: Date.now() })
    },
    [elements, removeElement, mutate, push]
  )

  // ── Duplicate selection (Ctrl/Cmd+D) ────────────────────────────────────
  const duplicateSelected = useCallback(() => {
    if (selectedIds.size === 0) return
    const elementsArray = getElementsArray({ elements } as any)
    let nextZ = elementsArray.length
    const ids = Array.from(selectedIds)
    const newIds: string[] = []
    ids.forEach((id) => {
      const el = elements.get(id)
      if (!el) return
      const clone = {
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
      } as BoardElement
      upsertElement(clone)
      mutate('INSERT', clone.id, clone)
      push({ type: 'CREATE', elementId: clone.id, forward: clone, inverse: null, timestamp: Date.now() })
      newIds.push(clone.id)
    })
    deselectAll()
    newIds.forEach((id, i) => selectElement(id, i > 0))
  }, [selectedIds, elements, userId, upsertElement, mutate, push, deselectAll, selectElement])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        const target = e.target as HTMLElement
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return
        e.preventDefault()
        duplicateSelected()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [duplicateSelected])

  // ── Export current view as PNG ──────────────────────────────────────────
  const exportPng = useCallback(() => {
    const stage = stageRef.current
    if (!stage) return
    const uri = stage.toDataURL({ pixelRatio: 2 })
    const link = document.createElement('a')
    link.download = `board-${boardId.slice(0, 8)}.png`
    link.href = uri
    link.click()
  }, [boardId])

  const cursorStyle =
    activeTool === 'pan' || spaceDown.current
      ? 'grab'
      : activeTool === 'freehand'
      ? 'crosshair'
      : activeTool === 'eraser'
      ? 'crosshair'
      : ['sticky', 'rect', 'circle', 'text'].includes(activeTool)
      ? 'cell'
      : 'default'

   return (
    <div className="relative w-screen h-screen overflow-hidden bg-paper">
      {/* Canvas Background */}
      <div
        className="relative w-full h-full overflow-hidden touch-none"
        style={{
          background: '#f7f8f5',
          backgroundImage:
            'radial-gradient(#c7cfd4 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      >
        {/* Export current view */}
        <button
          onClick={exportPng}
          className="
            absolute top-[max(56px,calc(env(safe-area-inset-top)+52px))] right-3 z-20
            bg-white/90 backdrop-blur-sm hover:bg-white
            w-9 h-9 rounded-xl shadow-md border border-ink-100
            flex items-center justify-center text-ink-600 hover:text-ink-900
            transition-colors
          "
          title="Export board as PNG"
          aria-label="Export board as PNG"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="M8 1.5v8.2M8 9.7 5 6.7M8 9.7l3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M2.5 11.5v1.8a1.2 1.2 0 0 0 1.2 1.2h8.6a1.2 1.2 0 0 0 1.2-1.2v-1.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
        <Stage
          ref={stageRef}
          width={stageSize.width}
          height={stageSize.height}
          x={view.x}
          y={view.y}
          scaleX={view.scale}
          scaleY={view.scale}
          onWheel={handleWheel}
          onMouseDown={handleStageMouseDown}
          onMouseMove={handleStageMouseMove}
          onMouseUp={handleStageMouseUp}
          style={{
            cursor: cursorStyle,
            touchAction: 'none',
          }}
        >
          <Layer>
            {/* Existing Elements */}
            {elementsArray.map((el: any) => (
              <ElementRenderer
                key={el.id}
                element={el}
                isSelected={selectedIds.has(el.id)}
                activeTool={activeTool}
                myColor={myColor ?? '#3468f0'}
                userId={userId}
                boardId={boardId}
                onSelect={(id: string, multi: boolean) =>
                  activeTool === 'eraser' ? eraseElement(id) : selectElement(id, multi)
                }
                onDragEnd={handleElementDragEnd}
                onDblClick={handleElementDblClick}
                mutate={mutate}
                push={push}
              />
            ))}

            {/* Live Freehand Preview */}
            {isDrawing && currentDrawPoints.length >= 4 && (
              <ElementRenderer
                element={{
                  id: '__preview__',
                  boardId,
                  type: 'freehand',
                  x: 0,
                  y: 0,
                  rotation: 0,
                  zIndex: 99999,
                  createdBy: userId,
                  updatedBy: userId,
                  createdAt: '',
                  updatedAt: '',
                  version: 0,
                  content: {
                    points: currentDrawPoints,
                    stroke: myColor ?? '#3468f0',
                    strokeWidth: 3,
                    tension: 0.5,
                  },
                }}
                isSelected={false}
                activeTool={activeTool}
                onSelect={() => {}}
                onDragEnd={() => {}}
                myColor={myColor ?? '#3468f0'}
                userId={userId}
                boardId={boardId}
                mutate={mutate}
                push={push}
              />
            )}

            {/* Selection Transformer */}
            <SelectionTransformer
              stageRef={stageRef}
              boardId={boardId}
            />
          </Layer>
        </Stage>

        {/* Remote Cursor Overlay */}
        <CursorOverlay
          stageRef={stageRef}
          view={view}
        />

        {/* Floating Text Editor */}
        {editingElementId && (
          <InPlaceEditor
            boardId={boardId}
            view={view}
          />
        )}

        {/* Minimap */}
        <Minimap
          stageWidth={stageSize.width}
          stageHeight={stageSize.height}
        />

        {/* Contextual style/actions panel for the current selection */}
        <SelectionPanel boardId={boardId} userId={userId} />
      </div>
    </div>
  )
}