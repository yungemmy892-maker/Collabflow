'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase/client'

export function CreateBoardForm({ userId }: { userId: string }) {
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from('boards')
      .insert({ name: name.trim(), owner_id: userId })
      .select()
      .single()
    setLoading(false)
    if (data) router.push(`/board/${data.id}`)
    if (error) alert('Error creating board: ' + error.message)
  }

  return (
    <div className="bg-white rounded-xl border border-ink-100 p-6">
      <h3 className="font-semibold text-ink-800 mb-4 font-display">Create a board</h3>
      <form onSubmit={handleCreate} className="flex flex-col gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Board name..."
          className="border border-ink-100 rounded-lg px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400/60 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
        />
        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="bg-indigo-500 text-white text-sm font-medium py-2 rounded-lg hover:bg-indigo-600 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Creating...' : 'Create board'}
        </button>
      </form>
    </div>
  )
}
