'use client'

import { useEffect, useRef, useCallback } from 'react'
import { Transformer } from 'react-konva'
import type Konva from 'konva'
import { useBoardStore } from '@/store/boardStore'
import { useHistoryStore } from '@/store/historyStore'
import { useOfflineSync } from '@/hooks/useOfflineSync'

interface SelectionTransformerProps {
  stageRef: React.RefObject<Konva.Stage | null>
  boardId: string
}

/**
 * Attaches a Konva Transformer to all currently selected nodes.
 * On transform end, persists new x/y/width/height/rotation to Supabase.
 */
export function SelectionTransformer({ stageRef, boardId }: SelectionTransformerProps) {
  const trRef = useRef<Konva.Transformer>(null)
  const { selectedIds, elements, upsertElement } = useBoardStore()
  const { push } = useHistoryStore()
  const { mutate } = useOfflineSync(boardId)

  // Attach transformer to selected Konva nodes
  useEffect(() => {
    const stage = stageRef.current
    const tr = trRef.current
    if (!stage || !tr) return

    const nodes: Konva.Node[] = []
    selectedIds.forEach((id) => {
      const node = stage.findOne(`#${id}`)
      if (node) nodes.push(node)
    })

    tr.nodes(nodes)
    tr.getLayer()?.batchDraw()
  }, [selectedIds, stageRef])

  const handleTransformEnd = useCallback(
    (e: Konva.KonvaEventObject<Event>) => {
      const node = e.target
      const id = node.id()
      const el = elements.get(id)
      if (!el) return

      // Konva applies scale transforms to the node — we need to absorb them
      // into explicit width/height and reset scale to 1
      const scaleX = node.scaleX()
      const scaleY = node.scaleY()

      const newX = node.x()
      const newY = node.y()
      const newWidth = Math.max(20, (el.width ?? 100) * scaleX)
      const newHeight = Math.max(20, (el.height ?? 100) * scaleY)
      const newRotation = node.rotation()

      // Reset Konva scale so it doesn't compound on next transform
      node.scaleX(1)
      node.scaleY(1)
      node.width(newWidth)
      node.height(newHeight)

      const prev = {
        x: el.x, y: el.y,
        width: el.width, height: el.height,
        rotation: el.rotation,
      }
      const patch = { x: newX, y: newY, width: newWidth, height: newHeight, rotation: newRotation }

      const updated = { ...el, ...patch, updatedAt: new Date().toISOString() }
      upsertElement(updated as typeof el)
      mutate('UPDATE', id, patch)
      push({
        type: 'UPDATE',
        elementId: id,
        forward: patch,
        inverse: prev,
        timestamp: Date.now(),
      })
    },
    [elements, upsertElement, mutate, push]
  )

  return (
    <Transformer
      ref={trRef}
      onTransformEnd={handleTransformEnd}
      rotateEnabled={true}
      keepRatio={false}
      boundBoxFunc={(oldBox: any, newBox: any) => {
        // Prevent collapsing below 20x20
        if (newBox.width < 20 || newBox.height < 20) return oldBox
        return newBox
      }}
      anchorStyleFunc={(anchor: any) => {
        // Make corner anchors slightly larger than edge anchors
        if (
          anchor.hasName('top-left') ||
          anchor.hasName('top-right') ||
          anchor.hasName('bottom-left') ||
          anchor.hasName('bottom-right')
        ) {
          anchor.cornerRadius(4)
          anchor.fill('#6366f1')
          anchor.stroke('white')
          anchor.strokeWidth(1.5)
          anchor.width(10)
          anchor.height(10)
          anchor.offsetX(5)
          anchor.offsetY(5)
        } else {
          anchor.fill('#6366f1')
          anchor.stroke('white')
          anchor.strokeWidth(1.5)
        }
      }}
      borderStroke="#6366f1"
      borderStrokeWidth={1.5}
      borderDash={[4, 2]}
    />
  )
}
