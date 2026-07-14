'use client'

import React, { useState } from 'react'
import { usePresenceStore } from '@/store/presenceStore'

export function ActiveUsers() {
  const { cursors, myUserId, myColor, myDisplayName } = usePresenceStore()
  const [expanded, setExpanded] = useState(false)
  const remoteUsers = Array.from(cursors.values()).filter((c) => c.userId !== myUserId)
  const allUsers = [
    ...(myDisplayName ? [{ userId: myUserId!, displayName: `${myDisplayName} (you)`, color: myColor ?? '#3468f0', isMe: true }] : []),
    ...remoteUsers.map((u) => ({ ...u, isMe: false })),
  ]

  const handleInvite = () => {
    navigator.clipboard.writeText(window.location.href)
    alert('Board link copied!')
  }

  return (
    <div className="absolute top-4 right-3 z-20 flex items-center gap-1.5">

      {/* ── DESKTOP: full pills ─────────────────────────────────────── */}
      <div className="hidden sm:flex items-center gap-1.5 flex-wrap justify-end max-w-[50vw]">
        {allUsers.map((user) => (
          <div
            key={user.userId}
            className="flex items-center gap-1.5 bg-white rounded-full px-2.5 py-1
                       shadow border border-slate-200 min-w-0"
          >
            <span
              className={`w-2.5 h-2.5 flex-shrink-0 rounded-full ring-2 ring-white ${!user.isMe ? 'animate-pulse' : ''}`}
              style={{ backgroundColor: user.color }}
            />
            <span className="text-xs text-slate-700 font-medium truncate max-w-[120px]">
              {user.displayName}
            </span>
          </div>
        ))}
        <button
          onClick={handleInvite}
          className="bg-indigo-600 text-white text-xs font-medium px-3 py-1.5
                     rounded-full hover:bg-indigo-700 active:bg-indigo-800
                     transition-colors shadow whitespace-nowrap flex-shrink-0"
        >
          + Invite
        </button>
      </div>

      {/* ── MOBILE: avatar stack + popover ─────────────────────────── */}
      <div className="flex sm:hidden items-center gap-2">
        {/* Stacked avatar dots */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center -space-x-1.5"
          aria-label="Show collaborators"
        >
          {allUsers.slice(0, 4).map((user) => (
            <span
              key={user.userId}
              className="w-7 h-7 rounded-full border-2 border-white shadow-sm flex items-center
                         justify-center text-white text-[10px] font-bold flex-shrink-0"
              style={{ backgroundColor: user.color }}
            >
              {user.displayName.charAt(0).toUpperCase()}
            </span>
          ))}
          {allUsers.length > 4 && (
            <span className="w-7 h-7 rounded-full border-2 border-white shadow-sm bg-slate-400
                             flex items-center justify-center text-white text-[9px] font-bold flex-shrink-0">
              +{allUsers.length - 4}
            </span>
          )}
        </button>

        {/* Invite button — compact on mobile */}
        <button
          onClick={handleInvite}
          className="bg-indigo-600 text-white text-xs font-semibold px-2.5 py-1.5
                     rounded-full hover:bg-indigo-700 active:bg-indigo-800
                     transition-colors shadow whitespace-nowrap"
        >
          Invite
        </button>

        {/* Popover on tap */}
        {expanded && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-30"
              onClick={() => setExpanded(false)}
            />
            <div className="absolute top-10 right-0 z-40 bg-white rounded-2xl shadow-xl
                            border border-slate-200 p-3 min-w-[180px] animate-fade-in">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2 px-1">
                In this board
              </p>
              {allUsers.map((user) => (
                <div key={user.userId} className="flex items-center gap-2 px-1 py-1.5 rounded-lg">
                  <span
                    className={`w-3 h-3 rounded-full flex-shrink-0 ${!user.isMe ? 'animate-pulse' : ''}`}
                    style={{ backgroundColor: user.color }}
                  />
                  <span className="text-sm text-slate-700 font-medium truncate">
                    {user.displayName}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}