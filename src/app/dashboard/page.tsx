import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CreateBoardForm } from './CreateBoardForm'
import { JoinBoardForm } from './JoinBoardForm'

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
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-slate-900">CollabFlow</h1>
          <form action="/api/auth/signout" method="POST">
            <button className="text-sm text-slate-500 hover:text-slate-700">Sign out</button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <CreateBoardForm userId={user.id} />
          <JoinBoardForm userId={user.id} />
        </div>

        <h2 className="text-lg font-semibold text-slate-700 mb-4">Your Boards</h2>

        {boards.length === 0 ? (
          <p className="text-slate-400 text-sm">No boards yet. Create one above!</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {boards.map((board: any) => (
              <Link
                key={board.id}
                href={`/board/${board.id}`}
                className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-shadow group"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">
                      {board.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(board.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                    ${board.role === 'owner' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
                    {board.role}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
