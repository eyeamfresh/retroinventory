import "server-only"

import { getData } from "./data"
import type { CollectibleRow, CollectibleStatsData } from "./data"

export type { CollectibleRow, CollectibleStatsData } from "./data"

export async function listCollectibles(userId: string): Promise<CollectibleRow[]> {
  const data = await getData()

  return data.listCollectibles(userId)
}

export async function getCollectibleById(
  userId: string,
  id: string,
): Promise<CollectibleRow | null> {
  const data = await getData()

  return data.getCollectibleById(userId, id)
}

export async function findCollectibleByCode(
  userId: string,
  code: string,
): Promise<CollectibleRow | null> {
  const data = await getData()

  return data.findCollectibleByCode(userId, code)
}

export async function getCollectibleStats(userId: string): Promise<CollectibleStatsData> {
  const data = await getData()

  return data.getCollectibleStats(userId)
}
