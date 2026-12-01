"use client"

import {
  deleteCollectibleLocal,
  deleteCollectiblesLocal,
  getCollectibleLocal,
  getCollectibleStatsLocal,
  insertCollectibleLocal,
  listCollectiblesLocal,
  setFavoriteLocal,
  updateCollectibleLocal,
  type StoredCollectible,
} from "@/lib/data/client"

export type { StoredCollectible }

/** List all collectibles for the current user (client-side, offline-first). */
export async function listCollectiblesClient(userId: string) {
  return listCollectiblesLocal(userId)
}

/** Get one collectible by id (client-side, offline-first). */
export async function getCollectibleByIdClient(
  userId: string,
  id: string,
): Promise<StoredCollectible | null> {
  return getCollectibleLocal(userId, id)
}

/** Get collectible stats (client-side, offline-first). */
export async function getCollectibleStatsClient(userId: string) {
  return getCollectibleStatsLocal(userId)
}

/** Insert a new collectible (client-side, offline-first). */
export async function insertCollectibleClient(
  userId: string,
  collectible: Omit<
    StoredCollectible,
    "id" | "userId" | "createdAt" | "updatedAt"
  > & { now: string },
): Promise<StoredCollectible> {
  return insertCollectibleLocal(userId, collectible)
}

/** Update an existing collectible (client-side, offline-first). */
export async function updateCollectibleClient(
  userId: string,
  id: string,
  update: Partial<
    Omit<StoredCollectible, "id" | "userId" | "createdAt" | "updatedAt">
  > & { now: string },
): Promise<number> {
  return updateCollectibleLocal(userId, id, update)
}

/** Delete a collectible (client-side, offline-first). */
export async function deleteCollectibleClient(
  userId: string,
  id: string,
): Promise<number> {
  return deleteCollectibleLocal(userId, id)
}

/** Delete multiple collectibles (client-side, offline-first). */
export async function deleteCollectiblesClient(
  userId: string,
  ids: string[],
): Promise<number> {
  return deleteCollectiblesLocal(userId, ids)
}

/** Toggle favorite (client-side, offline-first). */
export async function toggleCollectibleFavoriteClient(
  userId: string,
  id: string,
  favorite: boolean,
  now: string,
): Promise<number> {
  return setFavoriteLocal(userId, id, favorite, now)
}

/** Set barcode (client-side, offline-first). */
export async function setCollectibleBarcodeClient(
  userId: string,
  id: string,
  barcode: string | null,
  now: string,
): Promise<void> {
  await updateCollectibleLocal(userId, id, { barcode, now })
}

/** Update quantity (client-side, offline-first). */
export async function updateCollectibleQuantityClient(
  userId: string,
  id: string,
  quantity: number,
  now: string,
): Promise<number> {
  return updateCollectibleLocal(userId, id, { quantity, now })
}
