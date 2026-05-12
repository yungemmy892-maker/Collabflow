'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase/client'

export function JoinBoardForm({ userId }: { userId: string }) {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) return
    setLoading(true)
    const supabase = getSupabaseClient()

    // Find board by invite code
    const { data: board, error: boardError } = await supabase
      .from('boards')
      .select('id')
      .eq('invite_code', code.trim().toLowerCase())
      .single()

    if (!board || boardError) {
      alert('Invalid invite code')
      setLoading(false)
      return
    }

    // Add member (idempotent)
    const { error } = await supabase
      .from('board_members')
      .upsert({ board_id: board.id, user_id: userId, role: 'editor' })

    setLoading(false)
    if (!error) router.push(`/board/${board.id}`)
    else alert('Error joining board: ' + error.message)
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <h3 className="font-semibold text-slate-800 mb-4">Join a board</h3>
      <form onSubmit={handleJoin} className="flex flex-col gap-3">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Invite code..."
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
        />
        <button
          type="submit"
          disabled={loading || !code.trim()}
          className="bg-slate-800 text-white text-sm font-medium py-2 rounded-lg hover:bg-slate-900 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Joining...' : 'Join Board'}
        </button>
      </form>
    </div>
  )
}
