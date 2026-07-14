'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase/client'

export function JoinBoardForm({ userId }: { userId: string }) {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  // Extract invite code from a full URL or raw code
  const extractInviteCode = (input: string): string => {
    const trimmed = input.trim().toLowerCase()
    // Match a 12-character hex code (your default from gen_random_bytes(6))
    const hexMatch = trimmed.match(/([a-f0-9]{12})/i)
    if (hexMatch) return hexMatch[1]
    // If no hex found, return raw input (might still be correct)
    return trimmed
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) return
    setLoading(true)
    const supabase = getSupabaseClient()

    const inviteCode = extractInviteCode(code)

    // Use maybeSingle() instead of single()
    const { data: board, error: boardError } = await supabase
      .from('boards')
      .select('id')
      .eq('invite_code', inviteCode)
      .maybeSingle()   // returns null if not found (no 406)

    if (boardError || !board) {
      alert('Invalid invite code')
      setLoading(false)
      return
    }

    // Upsert membership (idempotent)
    const { error } = await supabase
      .from('board_members')
      .upsert({ board_id: board.id, user_id: userId, role: 'editor' })

    setLoading(false)
    if (!error) {
      router.push(`/board/${board.id}`)
    } else {
      alert('Error joining board: ' + error.message)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-ink-100 p-6">
      <h3 className="font-semibold text-ink-800 mb-4 font-display">Join a board</h3>
      <form onSubmit={handleJoin} className="flex flex-col gap-3">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Invite link or code (e.g., abc123def456)"
          className="border border-ink-100 rounded-lg px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400/60 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent font-mono"
        />
        <button
          type="submit"
          disabled={loading || !code.trim()}
          className="bg-ink-800 text-white text-sm font-medium py-2 rounded-lg hover:bg-ink-900 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Joining...' : 'Join board'}
        </button>
      </form>
    </div>
  )
}
