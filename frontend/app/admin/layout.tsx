import { redirect } from "next/navigation"
import Link from "next/link"
import { LayoutDashboard, Users, Activity, Bell, Stethoscope, LogOut, ShieldCheck } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { createSupabaseServer } from "@/lib/supabase/server"

function isConfiguredAdminUser(email?: string | null, metadata?: Record<string, unknown>) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return (
    metadata?.role === "admin" ||
    Boolean(adminEmail && email?.toLowerCase() === adminEmail)
  )
}

const navItems = [
  { href: "/admin", label: "Vue d'ensemble", icon: LayoutDashboard },
  { href: "/admin/users", label: "Utilisateurs", icon: Users },
  { href: "/admin/mesures", label: "Mesures", icon: Activity },
  { href: "/admin/alertes", label: "Alertes IA", icon: Bell },
  { href: "/admin/questions-medecin", label: "Questions médecin", icon: Stethoscope },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const { data: profil } = await supabase
    .from("profile")
    .select("role,email")
    .eq("id", user.id)
    .maybeSingle()

  const isAdmin =
    profil?.role === "admin" || isConfiguredAdminUser(user.email, user.user_metadata)

  if (!isAdmin) {
    redirect("/dashboard")
  }

  return (
    <div className="flex min-h-screen bg-muted/30">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-background border-r">
        <div className="flex items-center gap-2 px-6 py-5 border-b">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <span className="font-bold text-lg">Admin GlycéO</span>
        </div>

        <nav className="flex flex-col gap-1 p-3 flex-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t">
          <Separator className="mb-3" />
          <div className="px-3 py-2 text-xs text-muted-foreground">
            Connecté en tant que<br />
            <span className="font-medium text-foreground">{profil?.email ?? user.email}</span>
          </div>
          <Link
            href="/dashboard"
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors mt-1"
          >
            <LogOut className="h-4 w-4" />
            Retour app
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        <header className="h-14 border-b bg-background flex items-center px-6 gap-2 md:hidden">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <span className="font-bold">Admin GlycéO</span>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  )
}
