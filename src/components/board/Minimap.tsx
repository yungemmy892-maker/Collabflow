'use client'

import React, { useRef, useEffect, useCallback, useState } from 'react'
import { useBoardStore, getElementsArray } from '@/store/boardStore'
import type { BoardElement } from '@/types/board'

interface MinimapProps {
  stageWidth: number
  stageHeight: number
}

// Desktop size
const D_W = 176
const D_H = 116
// Mobile size (collapsed to just the toggle button, expanded to this)
const M_W = 140
const M_H = 92

const PADDING = 40

function getBoardBounds(elements: BoardElement[]) {
  if (elements.length === 0) return { minX: 0, minY: 0, maxX: 800, maxY: 600 }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const el of elements) {
    const w = el.width ?? 100
    const h = el.height ?? 100
    minX = Math.min(minX, el.x)
    minY = Math.min(minY, el.y)
    maxX = Math.max(maxX, el.x + w)
    maxY = Math.max(maxY, el.y + h)
  }
  return {
    minX: minX - PADDING, minY: minY - PADDING,
    maxX: maxX + PADDING, maxY: maxY + PADDING,
  }
}

function drawMap(
  ctx: CanvasRenderingContext2D,
  mapW: number,
  mapH: number,
  elements: BoardElement[],
  view: { x: number; y: number; scale: number },
  stageWidth: number,
  stageHeight: number,
) {
  ctx.clearRect(0, 0, mapW, mapH)

  // Dot-grid background
  ctx.fillStyle = '#f1f5f9'
  ctx.fillRect(0, 0, mapW, mapH)
  ctx.fillStyle = '#cbd5e1'
  for (let x = 8; x < mapW; x += 12) {
    for (let y = 8; y < mapH; y += 12) {
      ctx.beginPath()
      ctx.arc(x, y, 0.6, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const bounds = getBoardBounds(elements)
  const bW = bounds.maxX - bounds.minX
  const bH = bounds.maxY - bounds.minY
  const scale = Math.min(mapW / bW, mapH / bH)
  const offsetX = (mapW - bW * scale) / 2
  const offsetY = (mapH - bH * scale) / 2

  const toX = (x: number) => (x - bounds.minX) * scale + offsetX
  const toY = (y: number) => (y - bounds.minY) * scale + offsetY

  // Draw elements
  for (const el of elements) {
    const x = toX(el.x)
    const y = toY(el.y)
    const w = Math.max(2, (el.width ?? 100) * scale)
    const h = Math.max(2, (el.height ?? 100) * scale)

    ctx.save()
    switch (el.type) {
      case 'sticky':
        ctx.fillStyle = (el as any).content?.color ?? '#fef08a'
        ctx.shadowColor = 'rgba(0,0,0,0.12)'
        ctx.shadowBlur = 2
        ctx.fillRect(x, y, w, h)
        break
      case 'rect':
        ctx.fillStyle = (el as any).content?.fill ?? '#fff'
        ctx.strokeStyle = (el as any).content?.stroke ?? '#1e293b'
        ctx.lineWidth = 0.6
        ctx.fillRect(x, y, w, h)
        ctx.strokeRect(x, y, w, h)
        break
      case 'circle': {
        ctx.beginPath()
        ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2)
        ctx.fillStyle = (el as any).content?.fill ?? '#fff'
        ctx.strokeStyle = (el as any).content?.stroke ?? '#1e293b'
        ctx.lineWidth = 0.6
        ctx.fill()
        ctx.stroke()
        break
      }
      case 'freehand': {
        const pts: number[] = (el as any).content?.points ?? []
        if (pts.length < 4) break
        ctx.beginPath()
        ctx.moveTo(toX(pts[0]), toY(pts[1]))
        for (let i = 2; i < pts.length; i += 2) ctx.lineTo(toX(pts[i]), toY(pts[i + 1]))
        ctx.strokeStyle = (el as any).content?.stroke ?? '#1e293b'
        ctx.lineWidth = 1
        ctx.stroke()
        break
      }
      case 'text':
        ctx.fillStyle = (el as any).content?.fill ?? '#1e293b'
        ctx.font = `${Math.max(4, 7 * scale)}px sans-serif`
        ctx.fillText((el as any).content?.text ?? '', x, y + 7 * scale)
        break
      case 'image':
        ctx.fillStyle = '#e2e8f0'
        ctx.strokeStyle = '#94a3b8'
        ctx.lineWidth = 0.5
        ctx.fillRect(x, y, w, h)
        ctx.strokeRect(x, y, w, h)
        break
    }
    ctx.restore()
  }

  // Viewport indicator
  const vpX = toX(-view.x / view.scale)
  const vpY = toY(-view.y / view.scale)
  const vpW = (stageWidth / view.scale) * scale
  const vpH = (stageHeight / view.scale) * scale

  ctx.fillStyle = 'rgba(99,102,241,0.10)'
  ctx.fillRect(vpX, vpY, vpW, vpH)
  ctx.strokeStyle = '#6366f1'
  ctx.lineWidth = 1.5
  ctx.setLineDash([3, 2])
  ctx.strokeRect(vpX, vpY, vpW, vpH)
  ctx.setLineDash([])
}

export function Minimap({ stageWidth, stageHeight }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { elements, view, setView } = useBoardStore()
  const elementsArray = getElementsArray({ elements } as any)

  // Mobile: collapsed by default
  const [open, setOpen] = useState(false)
  // Detect mobile via window width
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const mapW = isMobile ? M_W : D_W
  const mapH = isMobile ? M_H : D_H

  // Redraw whenever anything changes
  useEffect(() => {
    if (isMobile && !open) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawMap(ctx, mapW, mapH, elementsArray, view, stageWidth, stageHeight)
  }, [elementsArray, view, stageWidth, stageHeight, mapW, mapH, open, isMobile])

  // Click / tap to pan
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect()
      const clickX = e.clientX - rect.left
      const clickY = e.clientY - rect.top

      const bounds = getBoardBounds(elementsArray)
      const bW = bounds.maxX - bounds.minX
      const bH = bounds.maxY - bounds.minY
      const scale = Math.min(mapW / bW, mapH / bH)
      const offsetX = (mapW - bW * scale) / 2
      const offsetY = (mapH - bH * scale) / 2

      const canvasX = (clickX - offsetX) / scale + bounds.minX
      const canvasY = (clickY - offsetY) / scale + bounds.minY

      setView({
        x: stageWidth / 2 - canvasX * view.scale,
        y: stageHeight / 2 - canvasY * view.scale,
      })
    },
    [elementsArray, view.scale, stageWidth, stageHeight, mapW, mapH, setView]
  )

  // ── MOBILE: toggle button + slide-up panel ────────────────────────────────
  if (isMobile) {
    // On mobile the bottom toolbar is ~70px tall (single row h-14 + py-2 + safe area)
    // Position the minimap just above it
    return (
      <div
        className="absolute z-20 left-3"
        style={{ bottom: 'calc(70px + env(safe-area-inset-bottom, 8px) + 8px)' }}
      >
        {/* Expanded panel */}
        {open && (
          <div className="mb-1.5 rounded-xl overflow-hidden shadow-xl
                          border border-slate-200 bg-white animate-scale-in">
            <div className="flex items-center justify-between px-2.5 pt-2 pb-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                Overview
              </span>
              <button
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-slate-600 w-5 h-5 flex items-center justify-center"
              >
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <canvas
              ref={canvasRef}
              width={mapW}
              height={mapH}
              onClick={handleClick}
              className="block cursor-pointer"
            />
          </div>
        )}

        {/* Toggle chip */}
        <button
          onClick={() => setOpen((v) => !v)}
          className={`
            flex items-center gap-1.5 px-3 h-8 rounded-full text-xs font-semibold
            shadow-md border transition-all active:scale-95
            ${open
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white text-slate-600 border-slate-200'}
          `}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <rect x="1" y="1" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.2"/>
            <rect x="7" y="1" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.2"/>
            <rect x="1" y="7" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.2"/>
            <rect x="7" y="7" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.2"
                  strokeDasharray="1.5 1"/>
          </svg>
          Map
        </button>
      </div>
    )
  }

  // ── DESKTOP: always visible, bottom-left ──────────────────────────────────
  return (
    <div className="absolute bottom-4 left-4 z-10 rounded-xl overflow-hidden
                    shadow-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between px-2.5 pt-1.5 pb-0.5">
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
          Overview
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={mapW}
        height={mapH}
        onClick={handleClick}
        className="block cursor-pointer"
      />
    </div>
  )
}