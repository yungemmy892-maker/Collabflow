'use client'

import React, { useRef, useEffect, useCallback } from 'react'
import { useBoardStore, getElementsArray } from '@/store/boardStore'
import type { BoardElement, ViewState } from '@/types/board'

interface MinimapProps {
  stageWidth: number
  stageHeight: number
}

const MAP_W = 180
const MAP_H = 120
const PADDING = 40  // canvas padding for computing bounds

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
    minX: minX - PADDING,
    minY: minY - PADDING,
    maxX: maxX + PADDING,
    maxY: maxY + PADDING,
  }
}

export function Minimap({ stageWidth, stageHeight }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { elements, view, setView } = useBoardStore()
  const elementsArray = getElementsArray({ elements } as any)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, MAP_W, MAP_H)

    // Background
    ctx.fillStyle = '#f1f5f9'
    ctx.fillRect(0, 0, MAP_W, MAP_H)

    const bounds = getBoardBounds(elementsArray)
    const bW = bounds.maxX - bounds.minX
    const bH = bounds.maxY - bounds.minY
    const scaleX = MAP_W / bW
    const scaleY = MAP_H / bH
    const scale = Math.min(scaleX, scaleY)

    // Offset to center content in minimap
    const offsetX = (MAP_W - bW * scale) / 2
    const offsetY = (MAP_H - bH * scale) / 2

    const toMapX = (x: number) => (x - bounds.minX) * scale + offsetX
    const toMapY = (y: number) => (y - bounds.minY) * scale + offsetY

    // Draw elements
    for (const el of elementsArray) {
      const x = toMapX(el.x)
      const y = toMapY(el.y)
      const w = (el.width ?? 100) * scale
      const h = (el.height ?? 100) * scale

      if (el.type === 'sticky') {
        ctx.fillStyle = (el as any).content?.color ?? '#fef08a'
        ctx.fillRect(x, y, w, h)
      } else if (el.type === 'rect') {
        ctx.fillStyle = (el as any).content?.fill ?? '#fff'
        ctx.strokeStyle = (el as any).content?.stroke ?? '#1e293b'
        ctx.lineWidth = 0.5
        ctx.fillRect(x, y, w, h)
        ctx.strokeRect(x, y, w, h)
      } else if (el.type === 'circle') {
        ctx.beginPath()
        ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2)
        ctx.fillStyle = (el as any).content?.fill ?? '#fff'
        ctx.strokeStyle = (el as any).content?.stroke ?? '#1e293b'
        ctx.lineWidth = 0.5
        ctx.fill()
        ctx.stroke()
      } else if (el.type === 'freehand') {
        const pts: number[] = (el as any).content?.points ?? []
        if (pts.length < 4) continue
        ctx.beginPath()
        ctx.moveTo(toMapX(pts[0]), toMapY(pts[1]))
        for (let i = 2; i < pts.length; i += 2) {
          ctx.lineTo(toMapX(pts[i]), toMapY(pts[i + 1]))
        }
        ctx.strokeStyle = (el as any).content?.stroke ?? '#1e293b'
        ctx.lineWidth = 1
        ctx.stroke()
      } else if (el.type === 'text') {
        ctx.fillStyle = (el as any).content?.fill ?? '#1e293b'
        ctx.font = `${Math.max(4, 8 * scale)}px sans-serif`
        ctx.fillText((el as any).content?.text ?? '', x, y + 8 * scale)
      }
    }

    // Viewport indicator
    // The viewport in canvas space: top-left = (-view.x/view.scale, -view.y/view.scale)
    const vpX = toMapX(-view.x / view.scale)
    const vpY = toMapY(-view.y / view.scale)
    const vpW = (stageWidth / view.scale) * scale
    const vpH = (stageHeight / view.scale) * scale

    ctx.strokeStyle = '#6366f1'
    ctx.lineWidth = 1.5
    ctx.setLineDash([3, 2])
    ctx.strokeRect(vpX, vpY, vpW, vpH)
    ctx.setLineDash([])

    ctx.fillStyle = 'rgba(99,102,241,0.08)'
    ctx.fillRect(vpX, vpY, vpW, vpH)
  }, [elementsArray, view, stageWidth, stageHeight])

  useEffect(() => {
    draw()
  }, [draw])

  // Click on minimap to pan viewport there
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect()
      const clickX = e.clientX - rect.left
      const clickY = e.clientY - rect.top

      const bounds = getBoardBounds(elementsArray)
      const bW = bounds.maxX - bounds.minX
      const bH = bounds.maxY - bounds.minY
      const scale = Math.min(MAP_W / bW, MAP_H / bH)
      const offsetX = (MAP_W - bW * scale) / 2
      const offsetY = (MAP_H - bH * scale) / 2

      // Reverse-map minimap click to canvas coords
      const canvasX = (clickX - offsetX) / scale + bounds.minX
      const canvasY = (clickY - offsetY) / scale + bounds.minY

      // Center viewport on that point
      setView({
        x: stageWidth / 2 - canvasX * view.scale,
        y: stageHeight / 2 - canvasY * view.scale,
      })
    },
    [elementsArray, view.scale, stageWidth, stageHeight, setView]
  )

  return (
    <div className="absolute bottom-4 left-4 z-10 rounded-xl overflow-hidden shadow-lg border border-slate-200 bg-white">
      <div className="text-[10px] text-slate-400 font-medium px-2 pt-1.5 pb-0.5 bg-white">
        Overview
      </div>
      <canvas
        ref={canvasRef}
        width={MAP_W}
        height={MAP_H}
        onClick={handleClick}
        className="block cursor-pointer"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  )
}
