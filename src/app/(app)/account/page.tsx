"use client"

import * as React from "react"
import { Banner } from "@/components/banner"
import {
  getCurrentUserLocal,
  getGuestUser,
  isOnline,
  type LocalUser,
} from "@/lib/data/client"
import { AccountView } from "./account-view"

export default function AccountPage() {
  const [user, setUser] = React.useState<LocalUser>(getGuestUser)
  const [online, setOnline] = React.useState(true)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setUser(getCurrentUserLocal() ?? getGuestUser())
    setOnline(isOnline())
    setMounted(true)

    const handler = () => setOnline(isOnline())
    window.addEventListener("online", handler)
    window.addEventListener("offline", handler)
    return () => {
      window.removeEventListener("online", handler)
      window.removeEventListener("offline", handler)
    }
  }, [])

  // Guest mode / offline-first: the account page is fully client-rendered so
  // it ships in the static-export APK and works without any server session.
  // Guests edit a local profile; cloud accounts sync via the sync button.
  return (
    <>
      <Banner
        title="Account"
        subtitle="Profile, password, and barcode settings."
      />
      <AccountView
        key={user.updatedAt}
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        }}
        isGuest={user.id === "guest"}
        isOnline={online && mounted}
      />
    </>
  )
}
