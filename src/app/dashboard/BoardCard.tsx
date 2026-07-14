'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase/client'

interface BoardCardProps {
  board: {
    id: string
    name: string
    created_at: string
    role: string
  }
}

export function BoardCard({ board }: BoardCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(board.name)
  const [busy, setBusy] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const isOwner = board.role === 'owner'

  useEffect(() => {
    if (!menuOpen) return
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [menuOpen])

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const trimmed = name.trim()
    if (!trimmed || trimmed === board.name) {
      setRenaming(false)
      setName(board.name)
      return
    }
    setBusy(true)
    const supabase = getSupabaseClient()
    const { error } = await supabase.from('boards').update({ name: trimmed }).eq('id', board.id)
    setBusy(false)
    setRenaming(false)
    if (error) {
      alert('Could not rename board: ' + error.message)
      setName(board.name)
    } else {
      router.refresh()
    }
  }

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!confirm(`Delete "${board.name}"? This removes the board for everyone and can't be undone.`)) return
    setBusy(true)
    const supabase = getSupabaseClient()
    const { error } = await supabase.from('boards').delete().eq('id', board.id)
    setBusy(false)
    if (error) {
      alert('Could not delete board: ' + error.message)
    } else {
      router.refresh()
    }
  }

  return (
    <div
      className={`
        group relative bg-white rounded-2xl border border-ink-100
        hover:border-indigo-300 hover:shadow-md
        transition-all duration-150
        overflow-hidden flex flex-col
        ${busy ? 'opacity-60 pointer-events-none' : ''}
      `}
    >
      <Link href={`/board/${board.id}`} className="contents">
        {/* Thumbnail — blueprint dot grid instead of a flat gradient */}
        <div
          className="w-full h-24 border-b border-ink-100 flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, #eef1f3 0%, #f4f5f0 100%)',
            backgroundImage:
              'radial-gradient(#c7cfd4 1px, transparent 1px), linear-gradient(135deg, #eef1f3 0%, #f4f5f0 100%)',
            backgroundSize: '14px 14px, 100% 100%',
          }}
        >
          <svg width="30" height="30" viewBox="0 0 30 30" fill="none" className="opacity-40 group-hover:opacity-60 transition-opacity">
            <path d="M6 24 L21 6 C22 4.7 24 5 24.8 6.6 C25.5 8 24.8 9.7 23.5 10.6 L9 24 L5 25 Z" fill="#dd7a0f" />
          </svg>
        </div>
      </Link>

      {/* Info */}
      <div className="flex items-start justify-between gap-2 p-4">
        <Link href={`/board/${board.id}`} className="min-w-0 flex-1">
          {renaming ? (
            <form onSubmit={handleRename} onClick={(e) => e.preventDefault()}>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={handleRename}
                onClick={(e) => e.stopPropagation()}
                className="w-full text-sm font-semibold text-ink-900 border border-indigo-300 rounded-md px-1.5 py-0.5 -ml-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </form>
          ) : (
            <h3 className="font-semibold text-ink-800 text-sm truncate group-hover:text-indigo-700 transition-colors">
              {board.name}
            </h3>
          )}
          <p className="text-xs text-ink-400 mt-0.5">
            {new Date(board.created_at).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
        </Link>

        <div className="flex items-center gap-1 flex-shrink-0">
          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full mt-0.5 ${
              isOwner ? 'bg-indigo-100 text-indigo-700' : 'bg-ink-50 text-ink-500'
            }`}
          >
            {board.role}
          </span>

          {isOwner && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setMenuOpen((v) => !v)
                }}
                className="w-6 h-6 rounded-md flex items-center justify-center text-ink-400 hover:bg-ink-50 hover:text-ink-700 transition-colors"
                aria-label="Board options"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                  <circle cx="8" cy="3" r="1.3" />
                  <circle cx="8" cy="8" r="1.3" />
                  <circle cx="8" cy="13" r="1.3" />
                </svg>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-7 z-10 bg-white rounded-xl shadow-lg border border-ink-100 py-1 min-w-[130px] animate-scale-in">
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setRenaming(true)
                      setMenuOpen(false)
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-ink-700 hover:bg-ink-50"
                  >
                    Rename
                  </button>
                  <button
                    onClick={handleDelete}
                    className="w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
