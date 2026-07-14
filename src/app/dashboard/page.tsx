import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CreateBoardForm } from './CreateBoardForm'
import { JoinBoardForm } from './JoinBoardForm'
import { BoardCard } from './BoardCard'
import { SignOutButton } from '@/components/ui/SignOutButton'
import { Wordmark } from '@/components/ui/AuthShell'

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
    <div className="min-h-screen w-full bg-paper">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ── Header ─────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between py-5 sm:py-8">
          <Wordmark />
          <SignOutButton />
        </div>

        {/* ── Create / Join ───────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-8">
          <CreateBoardForm userId={user.id} />
          <JoinBoardForm userId={user.id} />
        </div>

        {/* ── Boards section ──────────────────────────────────────────── */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-ink-700 font-display">
            Your boards
          </h2>
          {boards.length > 0 && (
            <span className="text-xs text-ink-400 font-medium">
              {boards.length} board{boards.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {boards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-ink-100 rounded-2xl">
            <div className="w-14 h-14 rounded-2xl bg-ink-50 flex items-center
                            justify-center mb-4">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 19 L16 5.5 C17 4 19.5 4.5 20 6.3 C20.4 7.8 19.5 9.4 18.2 10.2 L8 19 L4 20 Z"
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="text-sm font-semibold text-ink-600">No boards yet</p>
            <p className="text-xs text-ink-400 mt-1">
              Create one above or join with an invite code
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {boards.map((board: any) => (
              <BoardCard key={board.id} board={board} />
            ))}
          </div>
        )}

        {/* Bottom spacing — clears home indicator on iOS */}
        <div className="h-8 sm:h-12" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }} />
      </div>
    </div>
  )
}
