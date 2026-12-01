"use client"

/**
 * Client-side data driver backed by localStorage.
 *
 * Used when the app runs as a static export inside the Android APK (Capacitor
 * WebView), where there is no server and no D1. All collectibles, the current
 * user, and the auth session are persisted in localStorage so the APK is fully
 * self-sufficient and works without internet.
 *
 * When the device is online, the sync button (collection/gallery pages) pushes
 * local data to the deployed D1 backend and pulls remote data down via the
 * /api/collectibles sync endpoints.
 */

const STORAGE_PREFIX = "radstash"

function storageKey(userId: string, suffix: string) {
  return `${STORAGE_PREFIX}_${suffix}_${userId}`
}

const CURRENT_USER_KEY = `${STORAGE_PREFIX}_current_user`
const SESSION_KEY = `${STORAGE_PREFIX}_session`

export type StoredCollectible = {
  id: string
  userId: string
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

function nowISO() {
  return new Date().toISOString()
}

function randomId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)
}

/** Read all collectibles for a user from localStorage. */
export function listCollectiblesLocal(userId: string): StoredCollectible[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(storageKey(userId, "collectibles"))
    if (!raw) return []
    const parsed = JSON.parse(raw) as StoredCollectible[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/** Write all collectibles for a user to localStorage. */
function saveCollectiblesLocal(userId: string, items: StoredCollectible[]) {
  if (typeof window === "undefined") return
  window.localStorage.setItem(
    storageKey(userId, "collectibles"),
    JSON.stringify(items),
  )
}

/** Get one collectible by id. */
export function getCollectibleLocal(
  userId: string,
  id: string,
): StoredCollectible | null {
  return listCollectiblesLocal(userId).find((c) => c.id === id) ?? null
}

/** Insert a new collectible. */
export function insertCollectibleLocal(
  userId: string,
  collectible: Omit<StoredCollectible, "id" | "userId" | "createdAt" | "updatedAt"> & {
    now: string
  },
): StoredCollectible {
  const items = listCollectiblesLocal(userId)
  const item: StoredCollectible = {
    id: randomId(),
    userId,
    name: collectible.name,
    category: collectible.category,
    image: collectible.image ?? null,
    description: collectible.description,
    quantity: collectible.quantity,
    condition: collectible.condition,
    acquiredAt: collectible.acquiredAt ?? null,
    purchasePrice: collectible.purchasePrice ?? null,
    currentValue: collectible.currentValue ?? null,
    currency: collectible.currency,
    storageLocation: collectible.storageLocation,
    favorite: collectible.favorite,
    barcode: collectible.barcode ?? null,
    notes: collectible.notes,
    createdAt: collectible.now,
    updatedAt: collectible.now,
  }
  items.push(item)
  saveCollectiblesLocal(userId, items)
  return item
}

/** Update an existing collectible. Returns number of changes (0 or 1). */
export function updateCollectibleLocal(
  userId: string,
  id: string,
  updates: Partial<
    Omit<StoredCollectible, "id" | "userId" | "createdAt" | "updatedAt">
  > & { now: string },
): number {
  const items = listCollectiblesLocal(userId)
  const index = items.findIndex((c) => c.id === id)
  if (index === -1) return 0
  items[index] = {
    ...items[index],
    ...updates,
    updatedAt: updates.now,
  }
  saveCollectiblesLocal(userId, items)
  return 1
}

/** Delete a collectible. Returns number of changes. */
export function deleteCollectibleLocal(userId: string, id: string): number {
  const items = listCollectiblesLocal(userId)
  const filtered = items.filter((c) => c.id !== id)
  if (filtered.length === items.length) return 0
  saveCollectiblesLocal(userId, filtered)
  return 1
}

/** Delete multiple collectibles. Returns number deleted. */
export function deleteCollectiblesLocal(userId: string, ids: string[]): number {
  const idSet = new Set(ids)
  const items = listCollectiblesLocal(userId)
  const filtered = items.filter((c) => !idSet.has(c.id))
  const deleted = items.length - filtered.length
  if (deleted > 0) saveCollectiblesLocal(userId, filtered)
  return deleted
}

/** Toggle favorite. Returns number of changes. */
export function setFavoriteLocal(
  userId: string,
  id: string,
  favorite: boolean,
  now: string,
): number {
  return updateCollectibleLocal(userId, id, { favorite, now })
}

/** Get stats for a user's collection. */
export function getCollectibleStatsLocal(userId: string) {
  const items = listCollectiblesLocal(userId)
  const totalValue = items.reduce(
    (sum, c) => sum + (Number(c.currentValue) || 0),
    0,
  )
  const categories = new Set(
    items.map((c) => c.category).filter(Boolean),
  ).size
  return {
    count: items.length,
    totalValue,
    categories,
  }
}

/** Current user persisted in localStorage. */
export type LocalUser = {
  id: string
  name: string
  email: string
  role: "admin" | "member"
  avatar: string | null
  createdAt: string
  updatedAt: string
}

export function getCurrentUserLocal(): LocalUser | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(CURRENT_USER_KEY)
    if (!raw) return null
    return JSON.parse(raw) as LocalUser
  } catch {
    return null
  }
}

export function setCurrentUserLocal(user: LocalUser) {
  if (typeof window === "undefined") return
  window.localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
}

export function clearCurrentUserLocal() {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(CURRENT_USER_KEY)
  window.localStorage.removeItem(SESSION_KEY)
}

/** Detected online status. */
export function isOnline(): boolean {
  if (typeof window === "undefined") return true
  return window.navigator.onLine !== false
}

/**
 * The canonical guest user used when no account is signed in (guest mode).
 * All offline data is stored under this user id in localStorage.
 */
export const GUEST_USER_ID = "guest"

export function getGuestUser(): LocalUser {
  const now = new Date().toISOString()

  return {
    id: GUEST_USER_ID,
    name: "Guest",
    email: "guest@radstash.local",
    role: "member",
    avatar: null,
    createdAt: now,
    updatedAt: now,
  }
}

/**
 * Resolve the active local user id: the signed-in local user if present,
 * otherwise the guest. Single source of truth for localStorage keys.
 */
export function resolveLocalUserId(): string {
  if (typeof window === "undefined") return GUEST_USER_ID
  return getCurrentUserLocal()?.id ?? GUEST_USER_ID
}
