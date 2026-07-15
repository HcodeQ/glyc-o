import { createBrowserClient } from "@supabase/ssr"

/** Client Supabase côté navigateur (partage la session via cookies). */
export function createSupabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}
