"use client"

import * as React from "react"
import { Cloud, CloudOff, RefreshCw, AlertCircle } from "lucide-react"
import { resolveLocalUserId } from "@/lib/data/client"
import { Button } from "@/components/ui/button"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"

const SYNC_API_BASE = "https://radstash.eyeamfresh.blog/api/collectibles/sync"

/** Default local user used when running in the APK (static export) without a
 *  cloud account. All collectibles are stored under this user in localStorage. */
const LOCAL_USER_EMAIL = "local@radstash.app"

export type SyncCollectible = {
  id: string
  name: string
  category: string
  image: string | null
  description: string
  quantity: number
  condition: string
  acquiredAt: string | null
  purchasePrice: number | null
  currentValue: number | null
  currency: string
  storageLocation: string
  favorite: boolean
  barcode: string | null
  notes: string
  createdAt: string
  updatedAt: string
}

/** Read local collectibles from localStorage and normalize to SyncCollectible[]. */
export function readLocalCollectibles(userId: string): SyncCollectible[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(
      `radstash_collectibles_${userId}`,
    )
    if (!raw) return []
    const parsed = JSON.parse(raw) as Array<Record<string, unknown>>
    return parsed
      .filter((c) => c && typeof c.name === "string")
      .map((c) => ({
        id: String(c.id ?? ""),
        name: String(c.name ?? ""),
        category: String(c.category ?? ""),
        image: (c.image ?? null) as string | null,
        description: String(c.description ?? ""),
        quantity: Number(c.quantity ?? 1),
        condition: String(c.condition ?? "Mint"),
        acquiredAt: (c.acquiredAt ?? null) as string | null,
        purchasePrice:
          c.purchasePrice === null || c.purchasePrice === undefined
            ? null
            : Number(c.purchasePrice),
        currentValue:
          c.currentValue === null || c.currentValue === undefined
            ? null
            : Number(c.currentValue),
        currency: String(c.currency ?? "USD"),
        storageLocation: String(c.storageLocation ?? ""),
        favorite: Boolean(c.favorite),
        barcode: (c.barcode ?? null) as string | null,
        notes: String(c.notes ?? ""),
        createdAt: String(c.createdAt ?? ""),
        updatedAt: String(c.updatedAt ?? ""),
      }))
  } catch {
    return []
  }
}

/** Write merged collectibles back to localStorage. */
export function writeLocalCollectibles(
  userId: string,
  collectibles: SyncCollectible[],
) {
  if (typeof window === "undefined") return
  window.localStorage.setItem(
    `radstash_collectibles_${userId}`,
    JSON.stringify(collectibles),
  )
}

/**
 * Resolve the active local user id (signed-in local user or guest).
 * Delegates to the canonical resolver in lib/data/client.
 */
export function localUserId(): string {
  return resolveLocalUserId()
}

export function SyncButton({
  localUserId: userId,
  onSynced,
}: {
  localUserId: string
  onSynced?: (result: { pushed: number; pulled: number }) => void
}) {
  const [status, setStatus] = React.useState<
    "idle" | "syncing" | "success" | "error"
  >("idle")
  const [message, setMessage] = React.useState("")
  const [online, setOnline] = React.useState(
    typeof window !== "undefined" ? window.navigator.onLine : true,
  )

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

  async function handleSync() {
    if (!online) {
      setStatus("error")
      setMessage("You are offline. Connect to the internet to sync.")
      setTimeout(() => setStatus("idle"), 3000)
      return
    }

    setStatus("syncing")
    setMessage("Syncing with cloud...")

    try {
      const localItems = readLocalCollectibles(userId)

      // Push local data to the cloud.
      const pushRes = await fetch(SYNC_API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: LOCAL_USER_EMAIL,
          collectibles: localItems,
        }),
      })

      if (!pushRes.ok) {
        throw new Error(`Push failed: ${pushRes.status}`)
      }

      const pushResult = await pushRes.json()

      // Pull remote data from the cloud.
      const pullRes = await fetch(
        `${SYNC_API_BASE}?email=${encodeURIComponent(LOCAL_USER_EMAIL)}`,
      )

      if (!pullRes.ok) {
        throw new Error(`Pull failed: ${pullRes.status}`)
      }

      const pullResult = await pullRes.json()
      const remoteItems: SyncCollectible[] =
        (pullResult.collectibles as SyncCollectible[]) ?? []

      // Merge: remote data wins for conflicts (same id), local-only items kept.
      const byId = new Map<string, SyncCollectible>()
      remoteItems.forEach((c) => byId.set(c.id, c))
      localItems.forEach((c) => {
        if (!byId.has(c.id)) byId.set(c.id, c)
      })
      const merged = Array.from(byId.values())

      writeLocalCollectibles(userId, merged)

      setStatus("success")
      setMessage(
        `Synced: ${pushResult.upserted ?? 0} pushed, ${remoteItems.length} pulled.`,
      )
      onSynced?.({
        pushed: Number(pushResult.upserted ?? 0),
        pulled: remoteItems.length,
      })

      setTimeout(() => setStatus("idle"), 3000)
    } catch (error) {
      setStatus("error")
      setMessage(
        error instanceof Error
          ? `Sync failed: ${error.message}`
          : "Sync failed. Check your connection.",
      )
      setTimeout(() => setStatus("idle"), 4000)
    }
  }

  const icon = online ? (
    <Cloud className="size-4" />
  ) : (
    <CloudOff className="size-4" />
  )

  const statusUI =
    status === "syncing" ? (
      <RefreshCw className="size-4 animate-spin" />
    ) : status === "success" ? (
    icon
  ) : status === "error" ? (
    <AlertCircle className="size-4" />
  ) : (
    icon
  )

  const buttonContent = buttonContentFor(status, online)

  return (
    <div className="flex items-center gap-2">
      {status !== "idle" && (
        <Alert
          className="text-xs px-3 py-2"
          variant={status === "error" ? "destructive" : "default"}
        >
          <AlertTitle>{status === "success" ? "Synced" : status === "error" ? "Offline / Error" : "Syncing"}</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <Button
        type="button"
        size="sm"
        onClick={handleSync}
        disabled={status === "syncing" || !online}
        className="flex items-center gap-1.5"
      >
        {buttonContent}
      </Button>
    </div>
  )
}

function buttonContentFor(
  status: "idle" | "syncing" | "success" | "error",
  online: boolean,
): React.ReactNode {
  if (status === "syncing") {
    return (
      <>
        <RefreshCw className="animate-spin size-3.5" /> Syncing…
      </>
    )
  }

  if (online) {
    return (
      <>
        <Cloud className="size-3.5" /> Sync
      </>
    )
  }

  return (
    <>
      <CloudOff className="size-3.5" /> Sync (offline)
    </>
  )
}
