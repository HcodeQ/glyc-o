"use client"
import Image from "next/image"
import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { MoonIcon, SunIcon, Menu, X, CircleUser } from "lucide-react"
import { useTheme } from "next-themes"
import { Card } from "./ui/card"
import { signout } from "@/lib/auth-actions"
import { useSession } from "next-auth/react"
import { useUserStore } from "@/stores/userStore"

export default function Navigation() {
  const pathname = usePathname()
  const { setTheme, theme } = useTheme()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isUserOpen, setIsUserOpen] = useState(false)
  const userProfileRef = useRef<HTMLDivElement>(null)
  const toggleMenu = () => setIsMenuOpen(!isMenuOpen)
  const { data: session } = useSession()
  const { setUser, clearUser } = useUserStore()

  const navItems = [
    { href: "/dashboard", label: "Tableau de bord" },
    { href: "/journal", label: "Journal Glycémique" },
    { href: "/assistant", label: "Assistant Nutritionnel" },
    { href: "/coach", label: "Coach IA" },
  ]

  useEffect(() => {
    if (session?.user) {
      setUser({
        email: session.user.email ?? undefined,
        name: session.user.name ?? "",
        profilePicture: session.user.image ?? "",
      })
    } else {
      clearUser()
    }
  }, [session, setUser, clearUser])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userProfileRef.current && !userProfileRef.current.contains(event.target as Node)) {
        setIsUserOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  })

  const profilePicture = session?.user?.image
  const name = session?.user?.name
  const email = session?.user?.email

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="text-xl font-bold text-primary">Glycéo</span>
          </Link>
        </div>

        {/* Mobile menu button */}
        <Button variant="ghost" size="icon" className="md:hidden" onClick={toggleMenu}>
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-6">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "text-sm font-medium transition-colors hover:text-primary",
                pathname === item.href ? "text-primary font-semibold" : "text-muted-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
          <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
          </Button>
          <div className="relative" ref={userProfileRef}>
            <Button onClick={() => setIsUserOpen(!isUserOpen)} variant="ghost" size="icon">
              {profilePicture ? (
                <Image src={profilePicture} width={100} height={100} className="rounded-full w-8 h-8" alt="Photo de profil" />
              ) : <CircleUser className="h-5 w-5" />}
            </Button>

            {isUserOpen && (
              <div className="absolute left-1/2 transform -translate-x-1/2 top-10 z-50 w-48 bg-white shadow-lg rounded-md">
                <Card className="p-4">
                  <h2 className="text-lg font-semibold">{name}</h2>
                  <p className="text-sm text-muted-foreground">{email}</p>
                  <div className="mt-4">
                    <Button variant="outline" onClick={() => {
                      signout()
                      clearUser()
                      setIsUserOpen(false)
                    }} className="w-full">
                      Déconnexion
                    </Button>
                  </div>
                </Card>
              </div>
            )}
          </div>
        </nav>

        {/* Mobile navigation */}
        {isMenuOpen && (
          <div className="fixed inset-0 top-16 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:hidden animate-in slide-in-from-top">
            <nav className="flex flex-col gap-4 p-6 h-[calc(100vh-4rem)] overflow-y-auto">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-lg font-medium transition-colors hover:text-primary py-3 border-b border-border",
                    pathname === item.href ? "text-primary font-semibold" : "text-muted-foreground",
                  )}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <div className="flex items-center justify-between py-3 border-b border-border">
                <span className="text-lg font-medium">Thème</span>
                <Button
                  variant="outline"
                  onClick={() => {
                    setTheme(theme === "dark" ? "light" : "dark")
                  }}
                >
                  {theme === "dark" ? <SunIcon className="h-5 w-5 mr-2" /> : <MoonIcon className="h-5 w-5 mr-2" />}
                  {theme === "dark" ? "Mode Clair" : "Mode Sombre"}
                </Button>
              </div>
              <div className="mt-4 flex justify-center">
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
