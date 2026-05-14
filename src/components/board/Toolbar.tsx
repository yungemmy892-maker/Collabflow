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
  { id: 'select',   icon: <SelectIcon />,  label: 'Select',  shortcut: 'V' },
  { id: 'pan',      icon: <PanIcon />,      label: 'Pan',     shortcut: 'H' },
  { id: 'sticky',   icon: <StickyIcon />,   label: 'Sticky',  shortcut: 'S' },
  { id: 'rect',     icon: <RectIcon />,     label: 'Rect',    shortcut: 'R' },
  { id: 'circle',   icon: <CircleIcon />,   label: 'Circle',  shortcut: 'C' },
  { id: 'freehand', icon: <DrawIcon />,     label: 'Draw',    shortcut: 'D' },
  { id: 'text',     icon: <TextIcon />,     label: 'Text',    shortcut: 'T' },
  { id: 'image',    icon: <ImageIcon />,    label: 'Image',   shortcut: 'I' },
  { id: 'eraser',   icon: <EraserIcon />,   label: 'Eraser',  shortcut: 'E' },
]

const MIN_SCALE = 0.05
const MAX_SCALE = 8
const ZOOM_FACTOR = 1.12

export function Toolbar() {
  const { activeTool, setActiveTool, view, setView, resetView } = useBoardStore()
  const { handleUndo, handleRedo, canUndo, canRedo } = useUndoRedo()

  // Desktop keyboard shortcuts
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const map: Record<string, ToolType> = {
        v: 'select', h: 'pan', s: 'sticky', r: 'rect',
        c: 'circle', d: 'freehand', t: 'text', i: 'image', e: 'eraser',
      }
      const tool = map[e.key.toLowerCase()]
      if (tool) setActiveTool(tool)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [setActiveTool])

  const zoomOut = () => setView({ scale: Math.max(MIN_SCALE, view.scale / ZOOM_FACTOR) })
  const zoomIn  = () => setView({ scale: Math.min(MAX_SCALE, view.scale * ZOOM_FACTOR) })
  const zoomPct = `${Math.round(view.scale * 100)}%`

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════════
          DESKTOP  ≥ md  —  horizontal pill, top-centre
      ═══════════════════════════════════════════════════════════════ */}
      <div className={`
        hidden md:flex
        absolute top-4 left-1/2 -translate-x-1/2 z-20
        items-center gap-0.5
        bg-white rounded-2xl shadow-lg border border-slate-200/80
        px-2 py-1.5
      `}>
        {tools.map((tool, i) => (
          <React.Fragment key={tool.id}>
            {(i === 2 || i === 7) && <Sep />}
            <ToolBtn tool={tool} active={activeTool === tool.id} onClick={() => setActiveTool(tool.id)} />
          </React.Fragment>
        ))}
        <Sep />
        <IconBtn onClick={handleUndo} disabled={!canUndo} title="Undo ⌘Z"><UndoIcon /></IconBtn>
        <IconBtn onClick={handleRedo} disabled={!canRedo} title="Redo ⌘⇧Z"><RedoIcon /></IconBtn>
        <Sep />
        <IconBtn onClick={zoomOut} title="Zoom out"><MinusIcon /></IconBtn>
        <button
          onClick={resetView}
          className="px-2 h-9 rounded-xl text-xs text-slate-600 hover:bg-slate-100
                     font-mono tabular-nums min-w-[3.6rem] text-center transition-colors"
          title="Reset zoom"
        >
          {zoomPct}
        </button>
        <IconBtn onClick={zoomIn} title="Zoom in"><PlusIcon /></IconBtn>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          MOBILE  < md  —  fixed bottom bar, single row, scrollable
      ═══════════════════════════════════════════════════════════════ */}
      <div className={`
        md:hidden
        fixed bottom-0 left-0 right-0 z-20
        bg-white/95 backdrop-blur-sm
        border-t border-slate-200
        shadow-[0_-4px_16px_rgba(0,0,0,0.08)]
      `}
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 8px)' }}
      >
        {/* Single horizontally-scrollable row */}
        <div className="flex items-center overflow-x-auto scrollbar-hide px-2 py-2 gap-1">

          {/* ── Tools ── */}
          {tools.map((tool) => (
            <button
              key={tool.id}
              title={tool.label}
              onClick={() => setActiveTool(tool.id)}
              className={`
                flex-shrink-0 flex flex-col items-center justify-center
                gap-0.5 rounded-xl transition-all
                w-11 h-14
                ${activeTool === tool.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-500 active:bg-slate-100'}
              `}
            >
              <span className="w-5 h-5 flex items-center justify-center">{tool.icon}</span>
              <span className="text-[9px] font-medium leading-none tracking-tight">
                {tool.label}
              </span>
            </button>
          ))}

          {/* ── Divider ── */}
          <div className="flex-shrink-0 w-px h-10 bg-slate-200 mx-1" />

          {/* ── Undo / Redo ── */}
          <button
            onClick={handleUndo} disabled={!canUndo}
            className="flex-shrink-0 flex flex-col items-center justify-center gap-0.5
                       w-11 h-14 rounded-xl text-slate-500 active:bg-slate-100
                       disabled:opacity-25 disabled:pointer-events-none transition-all"
          >
            <span className="w-5 h-5 flex items-center justify-center"><UndoIcon /></span>
            <span className="text-[9px] font-medium leading-none">Undo</span>
          </button>
          <button
            onClick={handleRedo} disabled={!canRedo}
            className="flex-shrink-0 flex flex-col items-center justify-center gap-0.5
                       w-11 h-14 rounded-xl text-slate-500 active:bg-slate-100
                       disabled:opacity-25 disabled:pointer-events-none transition-all"
          >
            <span className="w-5 h-5 flex items-center justify-center"><RedoIcon /></span>
            <span className="text-[9px] font-medium leading-none">Redo</span>
          </button>

          {/* ── Divider ── */}
          <div className="flex-shrink-0 w-px h-10 bg-slate-200 mx-1" />

          {/* ── Zoom ── */}
          <button
            onClick={zoomOut}
            className="flex-shrink-0 flex flex-col items-center justify-center gap-0.5
                       w-11 h-14 rounded-xl text-slate-500 active:bg-slate-100 transition-all"
          >
            <span className="w-5 h-5 flex items-center justify-center text-lg font-light leading-none">−</span>
            <span className="text-[9px] font-medium leading-none">Out</span>
          </button>

          <button
            onClick={resetView}
            className="flex-shrink-0 flex flex-col items-center justify-center gap-0.5
                       px-1 h-14 min-w-[2.8rem] rounded-xl text-slate-500 active:bg-slate-100 transition-all"
          >
            <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums leading-none">
              {zoomPct}
            </span>
            <span className="text-[9px] font-medium leading-none text-slate-400">Zoom</span>
          </button>

          <button
            onClick={zoomIn}
            className="flex-shrink-0 flex flex-col items-center justify-center gap-0.5
                       w-11 h-14 rounded-xl text-slate-500 active:bg-slate-100 transition-all"
          >
            <span className="w-5 h-5 flex items-center justify-center text-lg font-light leading-none">+</span>
            <span className="text-[9px] font-medium leading-none">In</span>
          </button>

          {/* Trailing space so last item isn't flush against edge */}
          <div className="flex-shrink-0 w-2" />
        </div>
      </div>
    </>
  )
}

// ── Small reusable pieces ─────────────────────────────────────────────────────

function Sep() {
  return <div className="w-px h-6 bg-slate-200 mx-1 flex-shrink-0" />
}

function ToolBtn({ tool, active, onClick }: { tool: ToolConfig; active: boolean; onClick: () => void }) {
  return (
    <button
      title={`${tool.label}${tool.shortcut ? ` (${tool.shortcut})` : ''}`}
      onClick={onClick}
      className={`
        w-9 h-9 rounded-xl flex items-center justify-center transition-all text-sm flex-shrink-0
        ${active
          ? 'bg-indigo-600 text-white shadow-sm scale-95'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}
      `}
    >
      {tool.icon}
    </button>
  )
}

function IconBtn({
  onClick, disabled, title, children,
}: {
  onClick: () => void
  disabled?: boolean
  title?: string
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500
                 hover:bg-slate-100 hover:text-slate-800 transition-all flex-shrink-0
                 disabled:opacity-25 disabled:cursor-not-allowed"
    >
      {children}
    </button>
  )
}

// ── Icons ─────────────────────────────────────────────────────────────────────
function SelectIcon() { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 2L13 8.5L8.5 9.5L6.5 14.5L3 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg> }
function PanIcon()    { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M8 2v12M2 8h12M5 5L2 8l3 3M11 5l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg> }
function StickyIcon() { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.5"/><path d="M5 6h6M5 9h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> }
function RectIcon()   { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="2.5" y="4.5" width="11" height="7" rx="1" stroke="currentColor" strokeWidth="1.5"/></svg> }
function CircleIcon() { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5"/></svg> }
function DrawIcon()   { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M2 14c2-2 3-5 5-6s4 0 5-2-1-4-3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> }
function TextIcon()   { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 4h10M8 4v8M5 12h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> }
function ImageIcon()  { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.5"/><circle cx="5.5" cy="6.5" r="1" fill="currentColor"/><path d="M2 11l3.5-3 2.5 2.5 2-2 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg> }
function EraserIcon() { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M10 3L13 6L7 12H4L3 11L9 5L10 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M3 12h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> }
function UndoIcon()   { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 7V3L1 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M3 7C3 10.3 5.7 13 9 13s6-2.7 6-6-2.7-6-6-6H3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> }
function RedoIcon()   { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M13 7V3l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M13 7C13 10.3 10.3 13 7 13S1 10.3 1 7s2.7-6 6-6h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> }
function MinusIcon()  { return <svg width="12" height="2"  viewBox="0 0 12 2"  fill="none"><path d="M1 1h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg> }
function PlusIcon()   { return <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg> }