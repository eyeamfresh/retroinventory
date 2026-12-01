import "server-only"

import { getCloudflareContext } from "@opennextjs/cloudflare"

import { createD1Driver } from "./d1"
import { createLocalDriver, ensureLocalSeed } from "./local"
import type { DataDriver } from "./types"

const globalForData = globalThis as unknown as {
  __freshstockDataDriver?: DataDriver
}

/**
 * Resolve the storage driver for the current runtime:
 *  - Cloudflare Workers (OpenNext) -> D1, the database bound as `DB`
 *  - plain `next dev` / self-hosted Node -> node:sqlite files
 *
 * The driver is cached per process; no database work happens at import time
 * so bundling and prerendering never touch storage.
 */
export async function getData(): Promise<DataDriver> {
  if (globalForData.__freshstockDataDriver) {
    return globalForData.__freshstockDataDriver
  }

  let driver: DataDriver | undefined

  try {
    const context = getCloudflareContext()
    const db = (context?.env as { DB?: unknown } | undefined)?.DB

    if (db) {
      driver = createD1Driver(db as Parameters<typeof createD1Driver>[0])
    }
  } catch {
    // Not running on Cloudflare — fall back to local files.
  }

  if (!driver) {
    driver = await createLocalDriver()
    await ensureLocalSeed()
  }

  globalForData.__freshstockDataDriver = driver

  return driver
}

export type {
  DataDriver,
  CollectibleRow,
  CollectibleStatsData,
  NewCollectible,
  NewPendingUser,
  NewSession,
  NewUser,
  UpdateCollectible,
  PendingRow,
  UserRow,
  UserWithPassword,
} from "./types"

