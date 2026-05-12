'use client'

import React from 'react'
import { usePresenceStore } from '@/store/presenceStore'

export function ActiveUsers() {
  const { cursors, myUserId, myColor, myDisplayName } = usePresenceStore()
  const remoteUsers = Array.from(cursors.values()).filter((c) => c.userId !== myUserId)

  return (
    <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5">
      {/* Me */}
      {myDisplayName && (
        <div className="flex items-center gap-1.5 bg-white rounded-full px-2.5 py-1 shadow border border-slate-200">
          <span
            className="w-2.5 h-2.5 rounded-full ring-2 ring-white"
            style={{ backgroundColor: myColor ?? '#6366f1' }}
          />
          <span className="text-xs text-slate-700 font-medium">{myDisplayName} (you)</span>
        </div>
      )}

      {/* Remote users */}
      {remoteUsers.map((user) => (
        <div
          key={user.userId}
          className="flex items-center gap-1.5 bg-white rounded-full px-2.5 py-1 shadow border border-slate-200"
        >
          <span
            className="w-2.5 h-2.5 rounded-full ring-2 ring-white animate-pulse"
            style={{ backgroundColor: user.color }}
          />
          <span className="text-xs text-slate-700 font-medium">{user.displayName}</span>
        </div>
      ))}

      {/* Invite button */}
      <button
        onClick={() => {
          navigator.clipboard.writeText(window.location.href)
          alert('Board link copied!')
        }}
        className="bg-indigo-600 text-white text-xs font-medium px-3 py-1.5 rounded-full hover:bg-indigo-700 transition-colors shadow"
      >
        + Invite
      </button>
    </div>
  )
}
