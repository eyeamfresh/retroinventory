import type { CollectibleCondition, UserRole } from "../types"

export type UserRow = {
  id: string
  name: string
  email: string
  role: UserRole
  avatar: string | null
  createdAt: string
  updatedAt: string
}

export type UserWithPassword = UserRow & { passwordHash: string }

export type PendingRow = {
  id: string
  name: string
  email: string
  role: UserRole
  createdAt: string
  expiresAt: string
}

export type CollectibleRow = {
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

export type CollectibleStatsData = {
  count: number
  totalValue: number
  categories: number
}

export type NewUser = {
  id: string
  name: string
  email: string
  passwordHash: string
  role: UserRole
  now: string
}

export type NewSession = {
  id: string
  userId: string
  tokenHash: string
  expiresAt: string
  now: string
}

export type NewPendingUser = {
  id: string
  name: string
  email: string
  role: UserRole
  tokenHash: string
  expiresAt: string
  now: string
}

export type NewCollectible = {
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
  now: string
}

export type UpdateCollectible = {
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
  now: string
}

/**
 * Storage abstraction. Two drivers implement it:
 *  - local: node:sqlite files (accounts DB + one collectibles file per user)
 *  - d1:    Cloudflare D1 (single database, collectibles scoped by user_id)
 */
export type DataDriver = {
  kind: "local" | "d1"

  // Users
  getUserByEmail(email: string): Promise<UserWithPassword | null>
  getUserById(id: string): Promise<UserRow | null>
  insertUser(user: NewUser): Promise<void>
  deleteUser(id: string): Promise<void>
  deleteSessionsForUser(id: string): Promise<void>
  listUsers(): Promise<UserRow[]>
  countAdmins(): Promise<number>

  // Sessions
  insertSession(session: NewSession): Promise<void>
  findSessionUser(tokenHash: string): Promise<UserRow | null>
  deleteSessionByTokenHash(tokenHash: string): Promise<void>

  // Pending invites
  insertPendingUser(pending: NewPendingUser): Promise<void>
  deletePendingByEmail(email: string): Promise<void>
  deletePendingById(id: string): Promise<void>
  listPendingUsers(): Promise<PendingRow[]>
  getPendingByTokenHash(tokenHash: string): Promise<PendingRow | null>
  hasPendingInvite(email: string): Promise<boolean>

  // Collectibles (scoped to one user's catalog)
  listCollectibles(userId: string): Promise<CollectibleRow[]>
  getCollectibleById(userId: string, id: string): Promise<CollectibleRow | null>
  findCollectibleByCode(userId: string, code: string): Promise<CollectibleRow | null>
  getCollectibleStats(userId: string): Promise<CollectibleStatsData>
  insertCollectible(userId: string, collectible: NewCollectible): Promise<void>
  insertCollectibles(userId: string, collectibles: NewCollectible[]): Promise<void>
  updateCollectible(userId: string, update: UpdateCollectible): Promise<number>
  updateCollectibleQuantity(userId: string, id: string, quantity: number, now: string): Promise<number>
  setCollectibleFavorite(userId: string, id: string, favorite: boolean, now: string): Promise<number>
  setCollectibleBarcode(userId: string, id: string, barcode: string | null, now: string): Promise<void>
  deleteCollectible(userId: string, id: string): Promise<number>
  deleteCollectibles(userId: string, ids: string[]): Promise<number>

  // Profile
  updateUserProfile(userId: string, name: string, avatar: string | null, now: string): Promise<void>
  updateUserPassword(userId: string, passwordHash: string, now: string): Promise<void>
}
