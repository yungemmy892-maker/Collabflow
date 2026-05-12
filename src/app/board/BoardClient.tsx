'use client'

import { useEffect } from 'react'
import { Canvas } from '@/components/board/Canvas'
import { Toolbar } from '@/components/board/Toolbar'
import { ActiveUsers } from '@/components/presence/ActiveUsers'
import { usePresenceStore } from '@/store/presenceStore'
import { useRealtimeBoard } from '@/hooks/useRealtimeBoard'
import type { UserProfile } from '@/types/board'

interface BoardClientProps {
  boardId: string
  boardName: string
  userId: string
  userProfile: UserProfile
}

export function BoardClient({ boardId, boardName, userId, userProfile }: BoardClientProps) {
  const { setMyInfo } = usePresenceStore()

  // Initialize presence info
  useEffect(() => {
    setMyInfo(userId, userProfile.color, userProfile.displayName)
  }, [userId, userProfile, setMyInfo])

  // Subscribe to realtime board changes
  useRealtimeBoard(boardId)

  return (
    <div className="w-screen h-screen relative overflow-hidden">
      {/* Board name */}
      <div className="absolute top-4 left-4 z-10">
        <span className="bg-white text-slate-800 text-sm font-semibold px-3 py-1.5 rounded-lg shadow border border-slate-200">
          {boardName}
        </span>
      </div>

      {/* Toolbar */}
      <Toolbar />

      {/* Active users */}
      <ActiveUsers />

      {/* Main canvas */}
      <Canvas boardId={boardId} userId={userId} />
    </div>
  )
}
