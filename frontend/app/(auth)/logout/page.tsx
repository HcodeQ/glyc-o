"use client"

import { useClerk } from "@clerk/nextjs"
import { useEffect } from "react"

export default function LogoutPage() {
  const { signOut } = useClerk()

  useEffect(() => {
    void signOut({ redirectUrl: "/" })
  }, [signOut])

  return <div>Déconnexion en cours...</div>
}
