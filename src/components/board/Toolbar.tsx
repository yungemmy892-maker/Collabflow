'use client'

import React from 'react'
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
  { id: 'select',   icon: <SelectIcon />,   label: 'Select',      shortcut: 'V' },
  { id: 'pan',      icon: <PanIcon />,       label: 'Pan',         shortcut: 'H' },
  { id: 'sticky',   icon: <StickyIcon />,    label: 'Sticky Note', shortcut: 'S' },
  { id: 'rect',     icon: <RectIcon />,      label: 'Rectangle',   shortcut: 'R' },
  { id: 'circle',   icon: <CircleIcon />,    label: 'Circle',      shortcut: 'C' },
  { id: 'freehand', icon: <DrawIcon />,      label: 'Draw',        shortcut: 'D' },
  { id: 'text',     icon: <TextIcon />,      label: 'Text',        shortcut: 'T' },
  { id: 'image',    icon: <ImageIcon />,     label: 'Image',       shortcut: 'I' },
  { id: 'eraser',   icon: <EraserIcon />,    label: 'Eraser',      shortcut: 'E' },
]

export function Toolbar() {
  const { activeTool, setActiveTool, view, setView, resetView } = useBoardStore()
  const { handleUndo, handleRedo, canUndo, canRedo } = useUndoRedo()

  // Keyboard shortcuts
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
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-0.5 bg-white rounded-2xl shadow-toolbar border border-slate-200/80 px-2 py-1.5">
      {tools.map((tool, i) => (
        <React.Fragment key={tool.id}>
          {/* Divider before pan group and action group */}
          {(i === 2 || i === 7) && (
            <div className="w-px h-6 bg-slate-200 mx-1" />
          )}
          <button
            title={`${tool.label}${tool.shortcut ? ` (${tool.shortcut})` : ''}`}
            onClick={() => setActiveTool(tool.id)}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all text-sm
              ${
                activeTool === tool.id
                  ? 'bg-indigo-600 text-white shadow-sm scale-95'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
          >
            {tool.icon}
          </button>
        </React.Fragment>
      ))}

      <div className="w-px h-6 bg-slate-200 mx-1" />

      {/* Undo */}
      <button
        onClick={handleUndo}
        disabled={!canUndo}
        title="Undo (⌘Z)"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
      >
        <UndoIcon />
      </button>
      {/* Redo */}
      <button
        onClick={handleRedo}
        disabled={!canRedo}
        title="Redo (⌘⇧Z)"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
      >
        <RedoIcon />
      </button>

      <div className="w-px h-6 bg-slate-200 mx-1" />

      {/* Zoom out */}
      <button
        onClick={() => setView({ scale: Math.max(MIN_SCALE, view.scale / ZOOM_FACTOR) })}
        title="Zoom out"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-all text-lg font-light"
      >
        −
      </button>
      {/* Zoom % */}
      <button
        onClick={resetView}
        title="Reset zoom (click to fit)"
        className="px-2 h-9 rounded-xl text-xs text-slate-600 hover:bg-slate-100 font-mono tabular-nums transition-all min-w-[3.5rem] text-center"
      >
        {Math.round(view.scale * 100)}%
      </button>
      {/* Zoom in */}
      <button
        onClick={() => setView({ scale: Math.min(MAX_SCALE, view.scale * ZOOM_FACTOR) })}
        title="Zoom in"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-all text-lg font-light"
      >
        +
      </button>
    </div>
  )
}

const MIN_SCALE = 0.05
const MAX_SCALE = 8
const ZOOM_FACTOR = 1.12

// ── Icons ─────────────────────────────────────────────────────────────────────

function SelectIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M3 2L13 8.5L8.5 9.5L6.5 14.5L3 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
    </svg>
  )
}
function PanIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M8 2v12M2 8h12M5 5L2 8l3 3M11 5l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
function StickyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M5 6h6M5 9h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function RectIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="2.5" y="4.5" width="11" height="7" rx="1" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  )
}
function CircleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  )
}
function DrawIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M2 14c2-2 3-5 5-6s4 0 5-2-1-4-3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function TextIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M3 4h10M8 4v8M5 12h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function ImageIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <circle cx="5.5" cy="6.5" r="1" fill="currentColor"/>
      <path d="M2 11l3.5-3 2.5 2.5 2-2 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
function EraserIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M10 3L13 6L7 12H4L3 11L9 5L10 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M3 12h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function UndoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M3 7V3L1 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M3 7C3 10.3 5.7 13 9 13s6-2.7 6-6-2.7-6-6-6H3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function RedoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M13 7V3l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M13 7C13 10.3 10.3 13 7 13S1 10.3 1 7s2.7-6 6-6h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
