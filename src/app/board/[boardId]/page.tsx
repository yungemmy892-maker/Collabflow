import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { BoardClient } from './BoardClient'

interface Props {
  params: Promise<{ boardId: string }>   // 👈 Change to Promise
}

export default async function BoardPage({ params }: Props) {
  const { boardId } = await params       // 👈 Await the params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Check membership
  const { data: membership } = await supabase
    .from('board_members')
    .select('role')
    .eq('board_id', boardId)             // 👈 Use resolved boardId
    .eq('user_id', user.id)
    .single()

  if (!membership) redirect('/dashboard')

  // Get board info
  const { data: board } = await supabase
    .from('boards')
    .select('*')
    .eq('id', boardId)
    .single()

  if (!board) redirect('/dashboard')

  // Get user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return (
    <BoardClient
      boardId={boardId}
      boardName={board.name}
      userId={user.id}
      userProfile={profile}
    />
  )
}