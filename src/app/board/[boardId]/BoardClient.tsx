'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Canvas } from '@/components/board/Canvas'
import { Toolbar } from '@/components/board/Toolbar'
import { ActiveUsers } from '@/components/presence/ActiveUsers'
import { usePresenceStore } from '@/store/presenceStore'
import { useRealtimeBoard } from '@/hooks/useRealtimeBoard'
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll'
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
  const router = useRouter()

  // Lock body scroll while the canvas is mounted — without this, mobile
  // browsers let the page rubber-band/scroll behind the whiteboard.
  useLockBodyScroll()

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
      {/* ── Unified top-left bar: back + board name + invite ──────────────── */}
      <div
        className="
          absolute z-20 flex items-center gap-1.5
          top-[max(12px,env(safe-area-inset-top))] left-3
          max-w-[calc(100vw-24px)]
        "
      >
        <button
          onClick={() => router.push('/dashboard')}
          className="
            bg-white/90 backdrop-blur-sm hover:bg-white
            w-9 h-9 rounded-xl shadow-md border border-ink-100
            flex items-center justify-center text-ink-600 hover:text-ink-900
            transition-colors flex-shrink-0
          "
          aria-label="Back to dashboard"
          title="Back to dashboard"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="M9.5 3.5 5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <span
          className="
            bg-white/90 backdrop-blur-sm text-ink-800 text-xs sm:text-sm font-semibold
            px-3 py-2 rounded-xl shadow-md border border-ink-100
            truncate max-w-[38vw] sm:max-w-xs
          "
        >
          {boardName}
        </span>

        {inviteCode && (
          <button
            onClick={copyInviteCode}
            className="
              hidden sm:flex bg-white/90 backdrop-blur-sm hover:bg-white
              text-ink-600 hover:text-ink-900 text-xs font-mono
              px-3 py-2 rounded-xl shadow-md border border-ink-100
              transition-colors items-center gap-2 flex-shrink-0
            "
            title="Copy invite code"
          >
            <span>{inviteCode}</span>
            {copySuccess ? (
              <span className="text-emerald-600">✓</span>
            ) : (
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className="opacity-50">
                <rect x="5" y="5" width="8" height="8" rx="1.3" stroke="currentColor" strokeWidth="1.3" />
                <path d="M3 10.5V3.8A.8.8 0 0 1 3.8 3h6.7" stroke="currentColor" strokeWidth="1.3" />
              </svg>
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
