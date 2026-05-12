'use client'

import React, { memo, useCallback } from 'react'
import { Rect, Circle, Line, Text, Group, Image as KonvaImage } from 'react-konva'
import useImage from 'use-image'
import type Konva from 'konva'
import type {
  BoardElement,
  StickyNote,
  RectElement,
  CircleElement,
  FreehandElement,
  TextElement,
  ImageElement,
  ToolType,
  HistoryAction,
  MutationType,
} from '@/types/board'

interface ElementRendererProps {
  element: BoardElement
  isSelected: boolean
  activeTool: ToolType
  myColor: string
  userId: string
  boardId: string
  onSelect: (id: string, multi: boolean) => void
  onDragEnd: (id: string, x: number, y: number) => void
  onDblClick?: (id: string) => void
  mutate: (type: MutationType, elementId: string, payload: Partial<BoardElement>) => Promise<void>
  push: (action: HistoryAction) => void
}

// Image sub-component with use-image hook
function KonvaImageEl({
  element,
  isSelected,
  isDraggable,
  myColor,
  onSelect,
  onDragEnd,
}: {
  element: ImageElement
  isSelected: boolean
  isDraggable: boolean
  myColor: string
  onSelect: (id: string, multi: boolean) => void
  onDragEnd: (id: string, x: number, y: number) => void
}) {
  const [img] = useImage(element.content.url, 'anonymous')
  return (
    <KonvaImage
      id={element.id}
      image={img}
      x={element.x}
      y={element.y}
      width={element.width ?? 200}
      height={element.height ?? 150}
      rotation={element.rotation}
      opacity={element.content.opacity}
      draggable={isDraggable}
      stroke={isSelected ? myColor : undefined}
      strokeWidth={isSelected ? 2 : 0}
      onClick={(e: Konva.KonvaEventObject<MouseEvent>) => {
        e.cancelBubble = true
        onSelect(element.id, e.evt.shiftKey)
      }}
      onDragEnd={(e: Konva.KonvaEventObject<DragEvent>) => {
        onDragEnd(element.id, e.target.x(), e.target.y())
      }}
    />
  )
}

export const ElementRenderer = memo(function ElementRenderer({
  element,
  isSelected,
  activeTool,
  myColor,
  onSelect,
  onDragEnd,
  onDblClick,
}: ElementRendererProps) {
  const isDraggable = activeTool === 'select'

  const handleClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      e.cancelBubble = true
      onSelect(element.id, e.evt.shiftKey)
    },
    [element.id, onSelect]
  )

  const handleDragEnd = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      onDragEnd(element.id, e.target.x(), e.target.y())
    },
    [element.id, onDragEnd]
  )

  const handleDblClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      e.cancelBubble = true
      onDblClick?.(element.id)
    },
    [element.id, onDblClick]
  )

  const selectionStroke = isSelected ? myColor : undefined

  switch (element.type) {
    case 'sticky': {
      const { text, color, fontSize } = (element as StickyNote).content
      return (
        <Group
          id={element.id}
          x={element.x}
          y={element.y}
          rotation={element.rotation}
          draggable={isDraggable}
          onClick={handleClick}
          onDblClick={handleDblClick}
          onDragEnd={handleDragEnd}
        >
          <Rect
            width={element.width!}
            height={element.height!}
            fill={color}
            shadowColor="rgba(0,0,0,0.15)"
            shadowBlur={8}
            shadowOffset={{ x: 2, y: 2 }}
            cornerRadius={4}
            stroke={selectionStroke}
            strokeWidth={isSelected ? 2 : 0}
          />
          <Text
            text={text || 'Double-click to edit...'}
            x={12}
            y={12}
            width={element.width! - 24}
            height={element.height! - 24}
            fontSize={fontSize}
            fill={text ? '#1e293b' : '#94a3b8'}
            wrap="word"
            listening={false}
          />
        </Group>
      )
    }

    case 'rect': {
      const { fill, stroke, strokeWidth, cornerRadius } = (element as RectElement).content
      return (
        <Rect
          id={element.id}
          x={element.x}
          y={element.y}
          width={element.width!}
          height={element.height!}
          rotation={element.rotation}
          fill={fill}
          stroke={isSelected ? myColor : stroke}
          strokeWidth={isSelected ? 2 : strokeWidth}
          cornerRadius={cornerRadius}
          draggable={isDraggable}
          onClick={handleClick}
          onDragEnd={handleDragEnd}
          shadowColor="rgba(0,0,0,0.08)"
          shadowBlur={4}
        />
      )
    }

    case 'circle': {
      const { fill, stroke, strokeWidth } = (element as CircleElement).content
      const r = (element.width ?? 100) / 2
      return (
        <Circle
          id={element.id}
          x={element.x + r}
          y={element.y + r}
          radius={r}
          fill={fill}
          stroke={isSelected ? myColor : stroke}
          strokeWidth={isSelected ? 2 : strokeWidth}
          draggable={isDraggable}
          onClick={handleClick}
          onDragEnd={handleDragEnd}
        />
      )
    }

    case 'freehand': {
      const { points, stroke, strokeWidth, tension } = (element as FreehandElement).content
      return (
        <Line
          id={element.id}
          points={points}
          stroke={isSelected ? myColor : stroke}
          strokeWidth={strokeWidth}
          tension={tension}
          lineCap="round"
          lineJoin="round"
          draggable={isDraggable}
          onClick={handleClick}
          onDragEnd={handleDragEnd}
        />
      )
    }

    case 'text': {
      const { text, fontSize, fontFamily, fill, bold, italic } = (element as TextElement).content
      return (
        <Text
          id={element.id}
          x={element.x}
          y={element.y}
          text={text || 'Double-click to edit...'}
          fontSize={fontSize}
          fontFamily={fontFamily}
          fill={text ? fill : '#94a3b8'}
          fontStyle={[italic ? 'italic' : '', bold ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'}
          rotation={element.rotation}
          draggable={isDraggable}
          onClick={handleClick}
          onDblClick={handleDblClick}
          onDragEnd={handleDragEnd}
          stroke={isSelected ? myColor : undefined}
          strokeWidth={isSelected ? 0.5 : 0}
        />
      )
    }

    case 'image': {
      return (
        <KonvaImageEl
          element={element as ImageElement}
          isSelected={isSelected}
          isDraggable={isDraggable}
          myColor={myColor}
          onSelect={onSelect}
          onDragEnd={onDragEnd}
        />
      )
    }

    default:
      return null
  }
})
