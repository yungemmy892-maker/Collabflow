'use client'

import React, { useState } from 'react'
import { useBoardStore } from '@/store/boardStore'
import { useUndoRedo } from '@/hooks/useUndoRedo'
import type { ToolType } from '@/types/board'

interface ToolConfig {
  id: ToolType
  icon: React.ReactNode
  label: string
  shortcut?: string
}

const tools: ToolConfig[] = [
  { id: 'select',   icon: <SelectIcon />,   label: 'Select',    shortcut: 'V' },
  { id: 'pan',      icon: <PanIcon />,       label: 'Pan',       shortcut: 'H' },
  { id: 'sticky',   icon: <StickyIcon />,    label: 'Sticky',    shortcut: 'S' },
  { id: 'rect',     icon: <RectIcon />,      label: 'Rect',      shortcut: 'R' },
  { id: 'circle',   icon: <CircleIcon />,    label: 'Circle',    shortcut: 'C' },
  { id: 'freehand', icon: <DrawIcon />,      label: 'Draw',      shortcut: 'D' },
  { id: 'text',     icon: <TextIcon />,      label: 'Text',      shortcut: 'T' },
  { id: 'image',    icon: <ImageIcon />,     label: 'Image',     shortcut: 'I' },
  { id: 'eraser',   icon: <EraserIcon />,    label: 'Eraser',    shortcut: 'E' },
]

const MIN_SCALE = 0.05
const MAX_SCALE = 8
const ZOOM_FACTOR = 1.12

export function Toolbar() {
  const { activeTool, setActiveTool, view, setView, resetView } = useBoardStore()
  const { handleUndo, handleRedo, canUndo, canRedo } = useUndoRedo()

  // Keyboard shortcuts (desktop only)
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      switch (e.key.toLowerCase()) {
        case 'v': setActiveTool('select'); break
        case 'h': setActiveTool('pan'); break
        case 's': setActiveTool('sticky'); break
        case 'r': setActiveTool('rect'); break
        case 'c': setActiveTool('circle'); break
        case 'd': setActiveTool('freehand'); break
        case 't': setActiveTool('text'); break
        case 'i': setActiveTool('image'); break
        case 'e': setActiveTool('eraser'); break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [setActiveTool])

  return (
    <>
      {/* ── DESKTOP toolbar — top centre ───────────────────────────────────── */}
      <div className="hidden md:flex absolute top-4 left-1/2 -translate-x-1/2 z-20
                      items-center gap-0.5 bg-white rounded-2xl shadow-lg
                      border border-slate-200/80 px-2 py-1.5">
        <ToolButtons
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          showDividers
        />
        <Divider />
        <UndoRedoButtons
          handleUndo={handleUndo}
          handleRedo={handleRedo}
          canUndo={canUndo}
          canRedo={canRedo}
        />
        <Divider />
        <ZoomControls view={view} setView={setView} resetView={resetView} />
      </div>

      {/* ── MOBILE toolbar — bottom, horizontally scrollable ───────────────── */}
      <div className="md:hidden absolute bottom-0 left-0 right-0 z-20
                      bg-white border-t border-slate-200 shadow-[0_-2px_12px_rgba(0,0,0,0.08)]
                      pb-safe">
        {/* Tools row — scrollable */}
        <div className="flex items-center overflow-x-auto scrollbar-hide px-2 pt-2 pb-1 gap-1">
          {tools.map((tool) => (
            <button
              key={tool.id}
              title={tool.label}
              onClick={() => setActiveTool(tool.id)}
              className={`flex-shrink-0 flex flex-col items-center gap-0.5 w-12 py-1.5 rounded-xl transition-all
                ${activeTool === tool.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-500 hover:bg-slate-100 active:bg-slate-200'
                }`}
            >
              <span className="w-5 h-5 flex items-center justify-center">{tool.icon}</span>
              <span className="text-[9px] font-medium leading-none">{tool.label}</span>
            </button>
          ))}
        </div>

        {/* Actions row — undo/redo + zoom */}
        <div className="flex items-center justify-between px-3 pb-2 pt-1 gap-2">
          {/* Undo / Redo */}
          <div className="flex items-center gap-1">
            <button
              onClick={handleUndo}
              disabled={!canUndo}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500
                         bg-slate-100 active:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <UndoIcon />
            </button>
            <button
              onClick={handleRedo}
              disabled={!canRedo}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500
                         bg-slate-100 active:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <RedoIcon />
            </button>
          </div>

          {/* Zoom */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setView({ scale: Math.max(MIN_SCALE, view.scale / ZOOM_FACTOR) })}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600
                         bg-slate-100 active:bg-slate-200 text-lg font-light"
            >−</button>
            <button
              onClick={resetView}
              className="px-2 h-9 rounded-xl text-xs text-slate-600 bg-slate-100
                         active:bg-slate-200 font-mono tabular-nums min-w-[3.2rem] text-center"
            >
              {Math.round(view.scale * 100)}%
            </button>
            <button
              onClick={() => setView({ scale: Math.min(MAX_SCALE, view.scale * ZOOM_FACTOR) })}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600
                         bg-slate-100 active:bg-slate-200 text-lg font-light"
            >+</button>
          </div>
        </div>
      </div>
    </>
  )
}

// ── Shared sub-components ─────────────────────────────────────────────────────

function Divider() {
  return <div className="w-px h-6 bg-slate-200 mx-1 flex-shrink-0" />
}

function ToolButtons({
  activeTool,
  setActiveTool,
  showDividers,
}: {
  activeTool: ToolType
  setActiveTool: (t: ToolType) => void
  showDividers?: boolean
}) {
  return (
    <>
      {tools.map((tool, i) => (
        <React.Fragment key={tool.id}>
          {showDividers && (i === 2 || i === 7) && <Divider />}
          <button
            title={`${tool.label}${tool.shortcut ? ` (${tool.shortcut})` : ''}`}
            onClick={() => setActiveTool(tool.id)}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all text-sm flex-shrink-0
              ${activeTool === tool.id
                ? 'bg-indigo-600 text-white shadow-sm scale-95'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
          >
            {tool.icon}
          </button>
        </React.Fragment>
      ))}
    </>
  )
}

function UndoRedoButtons({
  handleUndo, handleRedo, canUndo, canRedo,
}: {
  handleUndo: () => void
  handleRedo: () => void
  canUndo: boolean
  canRedo: boolean
}) {
  return (
    <>
      <button onClick={handleUndo} disabled={!canUndo} title="Undo (⌘Z)"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500
                   hover:bg-slate-100 hover:text-slate-800 disabled:opacity-25
                   disabled:cursor-not-allowed transition-all">
        <UndoIcon />
      </button>
      <button onClick={handleRedo} disabled={!canRedo} title="Redo (⌘⇧Z)"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500
                   hover:bg-slate-100 hover:text-slate-800 disabled:opacity-25
                   disabled:cursor-not-allowed transition-all">
        <RedoIcon />
      </button>
    </>
  )
}

function ZoomControls({
  view, setView, resetView,
}: {
  view: { scale: number }
  setView: (v: Partial<{ scale: number }>) => void
  resetView: () => void
}) {
  return (
    <>
      <button onClick={() => setView({ scale: Math.max(MIN_SCALE, view.scale / ZOOM_FACTOR) })}
        title="Zoom out"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500
                   hover:bg-slate-100 hover:text-slate-800 transition-all text-lg font-light">
        −
      </button>
      <button onClick={resetView} title="Reset zoom"
        className="px-2 h-9 rounded-xl text-xs text-slate-600 hover:bg-slate-100
                   font-mono tabular-nums transition-all min-w-[3.5rem] text-center">
        {Math.round(view.scale * 100)}%
      </button>
      <button onClick={() => setView({ scale: Math.min(MAX_SCALE, view.scale * ZOOM_FACTOR) })}
        title="Zoom in"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500
                   hover:bg-slate-100 hover:text-slate-800 transition-all text-lg font-light">
        +
      </button>
    </>
  )
}

// ── Icons ─────────────────────────────────────────────────────────────────────

function SelectIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 2L13 8.5L8.5 9.5L6.5 14.5L3 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg>
}
function PanIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2v12M2 8h12M5 5L2 8l3 3M11 5l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
function StickyIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.5"/><path d="M5 6h6M5 9h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
}
function RectIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2.5" y="4.5" width="11" height="7" rx="1" stroke="currentColor" strokeWidth="1.5"/></svg>
}
function CircleIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5"/></svg>
}
function DrawIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 14c2-2 3-5 5-6s4 0 5-2-1-4-3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
}
function TextIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 4h10M8 4v8M5 12h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
}
function ImageIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.5"/><circle cx="5.5" cy="6.5" r="1" fill="currentColor"/><path d="M2 11l3.5-3 2.5 2.5 2-2 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
function EraserIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 3L13 6L7 12H4L3 11L9 5L10 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M3 12h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
}
function UndoIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 7V3L1 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M3 7C3 10.3 5.7 13 9 13s6-2.7 6-6-2.7-6-6-6H3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
}
function RedoIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M13 7V3l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M13 7C13 10.3 10.3 13 7 13S1 10.3 1 7s2.7-6 6-6h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
}