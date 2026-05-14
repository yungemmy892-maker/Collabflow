import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CreateBoardForm } from './CreateBoardForm'
import { JoinBoardForm } from './JoinBoardForm'
import { SignOutButton } from '@/components/ui/SignOutButton'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: memberships } = await supabase
    .from('board_members')
    .select('board_id, role, boards(id, name, created_at)')
    .eq('user_id', user.id)
    .order('joined_at', { ascending: false })

  const boards = (memberships ?? [])
    .map((m) => ({ ...(m.boards as any), role: m.role }))
    .filter(Boolean)

   return (
    /*
      Key fix: no overflow:hidden anywhere here.
      The page must scroll naturally on mobile.
      min-h-screen ensures the bg fills the viewport even when content is short.
    */
    <div className="min-h-screen w-full bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
 
        {/* ── Header ─────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between py-5 sm:py-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex-shrink-0
                            flex items-center justify-center shadow-sm">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="5" height="5" rx="1" fill="white"/>
                <rect x="9" y="2" width="5" height="5" rx="1" fill="white" opacity="0.7"/>
                <rect x="2" y="9" width="5" height="5" rx="1" fill="white" opacity="0.7"/>
                <rect x="9" y="9" width="5" height="5" rx="1" fill="white" opacity="0.4"/>
              </svg>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">
              CollabFlow
            </h1>
          </div>
          <SignOutButton />
        </div>
 
        {/* ── Create / Join ───────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-8">
          <CreateBoardForm userId={user.id} />
          <JoinBoardForm userId={user.id} />
        </div>
 
        {/* ── Boards section ──────────────────────────────────────────── */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-700">
            Your Boards
          </h2>
          {boards.length > 0 && (
            <span className="text-xs text-slate-400 font-medium">
              {boards.length} board{boards.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
 
        {boards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center
                            justify-center mb-4">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="8" height="8" rx="2"
                      stroke="#94a3b8" strokeWidth="1.5"/>
                <rect x="13" y="3" width="8" height="8" rx="2"
                      stroke="#94a3b8" strokeWidth="1.5"/>
                <rect x="3" y="13" width="8" height="8" rx="2"
                      stroke="#94a3b8" strokeWidth="1.5"/>
                <rect x="13" y="13" width="8" height="8" rx="2"
                      stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="2 2"/>
              </svg>
            </div>
            <p className="text-sm font-semibold text-slate-500">No boards yet</p>
            <p className="text-xs text-slate-400 mt-1">
              Create one above or join with an invite code
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {boards.map((board: any) => (
              <Link
                key={board.id}
                href={`/board/${board.id}`}
                className="group bg-white rounded-2xl border border-slate-200
                           hover:border-indigo-200 hover:shadow-md
                           active:scale-[0.98] transition-all duration-150
                           overflow-hidden flex flex-col"
              >
                {/* Thumbnail */}
                <div className="w-full h-24 bg-gradient-to-br from-indigo-50 via-white
                                to-slate-100 flex items-center justify-center border-b
                                border-slate-100">
                  <svg width="36" height="36" viewBox="0 0 36 36" fill="none"
                       className="opacity-20 group-hover:opacity-30 transition-opacity">
                    <rect x="4" y="4" width="12" height="12" rx="3" fill="#6366f1"/>
                    <rect x="20" y="4" width="12" height="12" rx="3" fill="#6366f1"/>
                    <rect x="4" y="20" width="12" height="12" rx="3" fill="#6366f1"/>
                    <rect x="20" y="20" width="12" height="12" rx="3" fill="#6366f1"
                          opacity="0.4"/>
                  </svg>
                </div>
 
                {/* Info */}
                <div className="flex items-start justify-between gap-2 p-4">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-800 text-sm truncate
                                   group-hover:text-indigo-600 transition-colors">
                      {board.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {new Date(board.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <span className={`
                    text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 mt-0.5
                    ${board.role === 'owner'
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-slate-100 text-slate-500'}
                  `}>
                    {board.role}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
 
        {/* Bottom spacing — clears home indicator on iOS */}
        <div className="h-8 sm:h-12" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }} />
      </div>
    </div>
  )
}