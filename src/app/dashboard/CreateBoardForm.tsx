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
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <h3 className="font-semibold text-slate-800 mb-4">Create a board</h3>
      <form onSubmit={handleCreate} className="flex flex-col gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Board name..."
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="bg-indigo-600 text-white text-sm font-medium py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Creating...' : 'Create Board'}
        </button>
      </form>
    </div>
  )
}
