"use client"

import * as React from "react"
import { AppShell } from "@/components/app-shell"
import {
  getGuestUser,
  getCurrentUserLocal,
  type LocalUser,
} from "@/lib/data/client"

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Guest mode: default to the canonical guest user. A locally signed-in
  // user replaces it after hydration. All offline data is scoped by the
  // same id resolved through resolveLocalUserId().
  const [user, setUser] = React.useState<LocalUser>(getGuestUser)

  React.useEffect(() => {
    const stored = getCurrentUserLocal()
    if (stored) {
      setUser(stored)
    }
  }, [])

  return <AppShell user={user}>{children}</AppShell>
}
