"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { createSupabaseBrowser } from "@/lib/supabase/client"

/**
 * S'abonne aux changements de la table `alerte` (Realtime) et rafraîchit la page
 * quand une alerte est créée ou modifiée. La RLS limite déjà aux alertes du médecin.
 */
export function AlertsLive() {
  const router = useRouter()

  useEffect(() => {
    const supabase = createSupabaseBrowser()
    const channel = supabase
      .channel("alertes-medecin")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "alerte" },
        () => router.refresh(),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [router])

  return null
}
