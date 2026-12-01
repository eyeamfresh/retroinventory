"use client"

import * as React from "react"
import { LogIn, LogOut, UserPlus } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { SignInDialog } from "@/components/auth/sign-in-dialog"
import { Logo } from "@/components/logo"
import { NavLinks } from "@/components/nav-links"
import { ThemeToggle } from "@/components/theme-toggle"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import type { User } from "@/lib/types"
import { clearCurrentUserLocal, getGuestUser } from "@/lib/data/client"

/** Live web app — used for auth flows that only exist on the server build. */
const CLOUD_APP_URL = "https://radstash.eyeamfresh.blog"

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

export function AppShell({
  user,
  children,
}: {
  user: User
  children: React.ReactNode
}) {
  const router = useRouter()
  const [online, setOnline] = React.useState(
    typeof window !== "undefined" ? window.navigator.onLine : true,
  )
  const isGuest = user.id === "guest"

  React.useEffect(() => {
    if (typeof window === "undefined") return
    const handler = () => setOnline(window.navigator.onLine)
    window.addEventListener("online", handler)
    window.addEventListener("offline", handler)
    return () => {
      window.removeEventListener("online", handler)
      window.removeEventListener("offline", handler)
    }
  }, [])

  function handleLogout() {
    clearCurrentUserLocal()
    // The bundled static export has no /login route — return to the
    // collection as a guest instead of navigating to a 404.
    if (online) {
      window.location.href = CLOUD_APP_URL + "/login"
    } else {
      // Stay in offline guest mode: seed the guest user and reload so the
      // shell header re-renders as Guest.
      window.localStorage.setItem(
        "radstash_current_user",
        JSON.stringify(getGuestUser()),
      )
      router.push("/collection")
      window.location.reload()
    }
  }

  function handleSignUp() {
    if (online) {
      window.location.href = CLOUD_APP_URL + "/signup"
    } else {
      toast.info(
        "Sign up needs an internet connection. Your collection is saved on this device and will sync once you're online.",
      )
    }
  }

  const [signInOpen, setSignInOpen] = React.useState(false)

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Link
            href="/"
            className="brand-lockup"
            aria-label="RadStash overview"
          >
            <Logo className="size-8 shrink-0" />
            <span>
              <span className="brand-wordmark block">RadStash</span>
              <span className="brand-submark">Personal archive</span>
            </span>
          </Link>

          <nav className="hidden md:block" aria-label="Primary navigation">
            <NavLinks isAdmin={user.role === "admin"} />
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />

            {isGuest ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSignInOpen(true)}
                >
                  <LogIn data-icon="inline-start" />
                  <span className="hidden sm:inline">Sign in</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleSignUp}
                >
                  <UserPlus data-icon="inline-start" />
                  <span className="hidden sm:inline">Sign up</span>
                </Button>
              </>
            ) : (
              <>
                <Link
                  href="/account"
                  title="Account settings"
                  className="shell-profile"
                >
                  <Avatar size="sm">
                    {user.avatar ? (
                      <AvatarImage src={user.avatar} alt={user.name} />
                    ) : null}
                    <AvatarFallback>{initials(user.name)}</AvatarFallback>
                  </Avatar>
                  <span className="hidden flex-col leading-none sm:flex">
                    <span className="font-display text-xs font-black tracking-wide uppercase">
                      {user.name}
                    </span>
                    <span className="mt-1 text-[10px] font-bold tracking-[0.12em] uppercase opacity-70">
                      {user.role === "admin" ? "Admin" : "Member"}
                    </span>
                  </span>
                </Link>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-current"
                  onClick={handleLogout}
                >
                  <LogOut data-icon="inline-start" />
                  <span className="hidden lg:inline">Sign out</span>
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="border-t-2 border-black px-3 py-2 md:hidden">
          <nav aria-label="Primary navigation" className="overflow-x-auto">
            <NavLinks isAdmin={user.role === "admin"} />
          </nav>
        </div>
      </header>

      <main className="app-main">{children}</main>

      <SignInDialog
        open={signInOpen}
        onOpenChange={setSignInOpen}
      />
    </div>
  )
}
