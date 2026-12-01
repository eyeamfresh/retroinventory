"use client"

import * as React from "react"
import { Loader2, LogIn } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { readLocalCollectibles, writeLocalCollectibles } from "@/components/sync/SyncButton"
import { setCurrentUserLocal } from "@/lib/data/client"

const CLOUD_APP_URL = "https://radstash.eyeamfresh.blog"

export type SignInResult = {
  id: string
  name: string
  email: string
  role: "admin" | "member"
  avatar: string | null
  createdAt: string
  updatedAt: string
}

/**
 * In-app sign-in for the Android APK (guest/offline mode).
 *
 * Verifies credentials against the cloud API, saves the account profile
 * locally, and pulls the account's cloud collection onto the device so the
 * app works offline immediately. Merges with (never deletes) local data.
 */
export function SignInDialog({
  open,
  onOpenChange,
  onSignedIn,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSignedIn?: (user: SignInResult) => void
}) {
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [isSigningIn, setIsSigningIn] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (open) {
      setEmail("")
      setPassword("")
      setError(null)
    }
  }, [open])

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    if (!email.trim() || !password) {
      setError("Enter your email and password.")
      return
    }

    setIsSigningIn(true)
    setError(null)

    try {
      const res = await fetch(`${CLOUD_APP_URL}/api/auth/me`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      })

      const result = (await res.json().catch(() => null)) as {
        ok?: boolean
        user?: SignInResult
        collectibles?: unknown[]
        error?: string
      } | null

      if (!res.ok || !result?.ok || !result.user) {
        setError(result?.error ?? "Sign in failed. Check your connection.")
        setIsSigningIn(false)
        return
      }

      // Persist the account locally (device profile switches to this user).
      setCurrentUserLocal(result.user)

      // Pull the cloud collection down for offline use, keeping any
      // local-only (guest-created) items. Remote wins on id conflicts.
      const userId = result.user.id
      const remote = (result.collectibles ?? []) as Array<
        Record<string, unknown>
      >
      const local = readLocalCollectibles(userId)
      const byId = new Map<string, Record<string, unknown>>()

      remote.forEach((c) => {
        if (c && typeof c.id === "string") byId.set(c.id, c)
      })
      local.forEach((c) => {
        const record = c as unknown as Record<string, unknown>
        if (!byId.has(String(record.id ?? ""))) byId.set(String(record.id ?? ""), record)
      })

      writeLocalCollectibles(
        userId,
        Array.from(byId.values()) as never,
      )

      toast.success(`Signed in as ${result.user.name}`)
      onOpenChange(false)
      onSignedIn?.(result.user)
      window.location.reload()
    } catch {
      setError("Could not reach the server. Check your internet connection.")
      setIsSigningIn(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sign in</DialogTitle>
          <DialogDescription>
            Sign in with your RadStash account to load your collection on this
            device. It will stay available offline.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="signin-email">Email</FieldLabel>
              <Input
                id="signin-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="signin-password">Password</FieldLabel>
              <Input
                id="signin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <FieldDescription>
                Your RadStash account password.
              </FieldDescription>
            </Field>
          </FieldGroup>

          {error ? (
            <p role="alert" className="form-error">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSigningIn}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSigningIn}>
              {isSigningIn ? (
                <Loader2 className="animate-spin" data-icon="inline-start" />
              ) : (
                <LogIn data-icon="inline-start" />
              )}
              {isSigningIn ? "Signing in" : "Sign in"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
