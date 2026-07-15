"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { LogOut, MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { createSupabaseBrowser } from "@/lib/supabase/client"

export default function Navigation() {
  const pathname = usePathname()
  const router = useRouter()
  const { setTheme, theme } = useTheme()
  const [email, setEmail] = useState<string | null>(null)
  const [role, setRole] = useState<string | null>(null)
  const supabase = useMemo(() => createSupabaseBrowser(), [])

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) {
        setEmail(null)
        setRole(null)
        return
      }

      const { data } = await supabase
        .from("profile")
        .select("role")
        .eq("id", user.id)
        .maybeSingle()

      setRole(data?.role ?? (user.user_metadata?.role as string | undefined) ?? null)
      setEmail(user.email ?? null)
    })
  }, [supabase])

  const isAdmin = role === "admin"
  const homeHref = isAdmin ? "/admin" : "/dashboard"
  const navItems = isAdmin
    ? [
        { href: "/admin", label: "Tableau de bord" },
        { href: "/admin/users", label: "Patients" },
        { href: "/admin/medecins", label: "Medecins" },
      ]
    : [
        { href: "/dashboard", label: "Tableau de bord" },
        { href: "/dashboard/patients", label: "Patients" },
      ]

  async function deconnexion() {
    await supabase.auth.signOut()
    router.push("/login")
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        <Link href={homeHref} className="text-xl font-bold text-primary">
          GlycO
        </Link>

        <nav className="flex items-center gap-4 sm:gap-6">
          {email &&
            navItems.map((item) => {
              const active =
                pathname === item.href || (item.href !== homeHref && pathname.startsWith(item.href))

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-sm font-medium transition-colors hover:text-primary",
                    active ? "text-primary font-semibold" : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
          </Button>
          {email && (
            <Button variant="ghost" size="icon" onClick={deconnexion} title="Deconnexion">
              <LogOut className="h-5 w-5" />
            </Button>
          )}
        </nav>
      </div>
    </header>
  )
}
