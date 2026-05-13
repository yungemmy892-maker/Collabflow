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
    <div className="min-h-screen bg-slate-50 overflow-y-auto overflow-x-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
 
        {/* Header */}
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Logo mark */}
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center flex-shrink-0">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="5" height="5" rx="1" fill="white"/>
                <rect x="9" y="2" width="5" height="5" rx="1" fill="white" opacity="0.7"/>
                <rect x="2" y="9" width="5" height="5" rx="1" fill="white" opacity="0.7"/>
                <rect x="9" y="9" width="5" height="5" rx="1" fill="white" opacity="0.4"/>
              </svg>
            </div>
            <h1 className="text-xl sm:text-3xl font-bold text-slate-900 truncate">CollabFlow</h1>
          </div>
          <SignOutButton />
        </div>
 
        {/* Create / Join — stacked on mobile, side-by-side on md+ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <CreateBoardForm userId={user.id} />
          <JoinBoardForm userId={user.id} />
        </div>
 
        {/* Boards list */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base sm:text-lg font-semibold text-slate-700">Your Boards</h2>
          {boards.length > 0 && (
            <span className="text-xs text-slate-400 font-medium">{boards.length} board{boards.length !== 1 ? 's' : ''}</span>
          )}
        </div>
 
        {boards.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <rect x="2" y="2" width="8" height="8" rx="2" stroke="#94a3b8" strokeWidth="1.5"/>
                <rect x="12" y="2" width="8" height="8" rx="2" stroke="#94a3b8" strokeWidth="1.5"/>
                <rect x="2" y="12" width="8" height="8" rx="2" stroke="#94a3b8" strokeWidth="1.5"/>
                <rect x="12" y="12" width="8" height="8" rx="2" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="2 2"/>
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-500">No boards yet</p>
            <p className="text-xs mt-1">Create one above or join with an invite code</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
            {boards.map((board: any) => (
              <Link
                key={board.id}
                href={`/board/${board.id}`}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5
                           hover:shadow-md active:scale-[0.98] transition-all group
                           flex flex-col gap-3"
              >
                {/* Board preview placeholder */}
                <div className="w-full h-20 sm:h-24 rounded-xl bg-gradient-to-br
                                from-indigo-50 to-slate-100 border border-slate-100
                                flex items-center justify-center overflow-hidden">
                  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="opacity-30">
                    <rect x="4" y="4" width="10" height="10" rx="2" fill="#6366f1"/>
                    <rect x="18" y="4" width="10" height="10" rx="2" fill="#6366f1"/>
                    <rect x="4" y="18" width="10" height="10" rx="2" fill="#6366f1"/>
                  </svg>
                </div>
 
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-800 group-hover:text-indigo-600
                                   transition-colors truncate text-sm sm:text-base">
                      {board.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {new Date(board.created_at).toLocaleDateString(undefined, {
                        month: 'short', day: 'numeric', year: 'numeric',
                      })}
                    </p>
                  </div>
                  <span className={`text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-semibold
                                    flex-shrink-0 mt-0.5
                    ${board.role === 'owner'
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-slate-100 text-slate-600'}`}>
                    {board.role}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
 
        {/* Bottom spacing for mobile home indicator */}
        <div className="pb-safe h-4" />
      </div>
    </div>
  )
}