'use client'

import { useEffect, useState } from 'react'
import { Canvas } from '@/components/board/Canvas'
import { Toolbar } from '@/components/board/Toolbar'
import { ActiveUsers } from '@/components/presence/ActiveUsers'
import { usePresenceStore } from '@/store/presenceStore'
import { useRealtimeBoard } from '@/hooks/useRealtimeBoard'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { UserProfile } from '@/types/board'

interface BoardClientProps {
  boardId: string
  boardName: string
  userId: string
  userProfile: UserProfile
}

export function BoardClient({ boardId, boardName, userId, userProfile }: BoardClientProps) {
  const { setMyInfo } = usePresenceStore()
  const [inviteCode, setInviteCode] = useState<string | null>(null)
  const [copySuccess, setCopySuccess] = useState(false)

  // Initialize presence info
  useEffect(() => {
    setMyInfo(userId, userProfile.color, userProfile.displayName)
  }, [userId, userProfile, setMyInfo])

  // Subscribe to realtime board changes
  useRealtimeBoard(boardId)

  // Fetch invite code for this board
  useEffect(() => {
    const fetchInviteCode = async () => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('boards')
        .select('invite_code')
        .eq('id', boardId)
        .single()
      if (!error && data) {
        setInviteCode(data.invite_code)
      } else {
        console.error('Failed to fetch invite code:', error)
      }
    }
    fetchInviteCode()
  }, [boardId])

  const copyInviteCode = async () => {
    if (!inviteCode) return
    await navigator.clipboard.writeText(inviteCode)
    setCopySuccess(true)
    setTimeout(() => setCopySuccess(false), 2000)
  }

  return (
    <div className="w-screen h-screen relative overflow-hidden">
      {/* Top bar with board name and invite code */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
        <span className="bg-white text-slate-800 text-sm font-semibold px-3 py-1.5 rounded-lg shadow border border-slate-200">
          {boardName}
        </span>
        
        {inviteCode && (
          <button
            onClick={copyInviteCode}
            className="bg-white hover:bg-slate-50 text-slate-700 text-sm font-mono px-3 py-1.5 rounded-lg shadow border border-slate-200 transition-colors flex items-center gap-2"
            title="Copy invite code"
          >
            <span>Invite: {inviteCode}</span>
            {copySuccess ? (
              <span className="text-green-600 text-xs">✓ Copied!</span>
            ) : (
              <span className="text-slate-400 text-xs">📋</span>
            )}
          </button>
        )}
      </div>

      {/* ── Desktop ActiveUsers (absolute, top-right) ────────────────────── */}
      <div className="hidden sm:block">
        <ActiveUsers />
      </div>
 
      {/* ── Desktop Toolbar (absolute, top-centre) ───────────────────────── */}
      <Toolbar />
 
      <div className="flex-1 relative md:pb-0 pb-[110px]">
        <Canvas boardId={boardId} userId={userId} />
      </div>
    </div>
  )
}