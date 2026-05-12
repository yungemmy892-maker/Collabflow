'use client'

import React from 'react'
import { usePresenceStore } from '@/store/presenceStore'
import type { ViewState } from '@/types/board'
import type Konva from 'konva'

interface CursorOverlayProps {
  stageRef: React.RefObject<Konva.Stage | null>
  view: ViewState
}

export function CursorOverlay({ view }: CursorOverlayProps) {
  const { cursors, myUserId } = usePresenceStore()

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {Array.from(cursors.values())
        .filter((c) => c.userId !== myUserId)
        .map((cursor) => {
          // Convert canvas coords to screen coords
          const screenX = cursor.x * view.scale + view.x
          const screenY = cursor.y * view.scale + view.y

          return (
            <div
              key={cursor.userId}
              className="absolute flex flex-col items-start transition-transform duration-75"
              style={{ transform: `translate(${screenX}px, ${screenY}px)` }}
            >
              {/* Cursor SVG */}
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path
                  d="M4 2L16 10L10 11L7 18L4 2Z"
                  fill={cursor.color}
                  stroke="white"
                  strokeWidth="1.5"
                />
              </svg>
              {/* Name badge */}
              <span
                className="text-white text-xs px-1.5 py-0.5 rounded-full mt-0.5 font-medium whitespace-nowrap shadow-sm"
                style={{ backgroundColor: cursor.color }}
              >
                {cursor.displayName}
              </span>
            </div>
          )
        })}
    </div>
  )
}
