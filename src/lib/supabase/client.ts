import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  )
}

// Singleton for use in client components / hooks
let client: ReturnType<typeof createClient> | null = null

export function getSupabaseClient() {
  if (!client) client = createClient()
  return client
}
