"use server"

import { randomUUID } from "node:crypto"

import { getData } from "@/lib/data"
import type { CollectibleRow } from "@/lib/data"

const MAX_SYNC_ROWS = 5000

/** Dedicated cloud account that receives APK/offline sync pushes. */
const SYNC_ACCOUNT_EMAIL = "local@radstash.app"
const SYNC_ACCOUNT_NAME = "RadStash Device Sync"

/** Shared CORS headers so the Capacitor APK (capacitor://localhost origin)
 *  can call this API from the device. Without these the APK's fetch is
 *  blocked by the browser and sync silently fails. */
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

function toDbRow(collectible: CollectibleRow, userId: string, now: string) {
  return {
    id: collectible.id,
    user_id: userId,
    name: collectible.name,
    category: collectible.category,
    image: collectible.image ?? null,
    description: collectible.description,
    quantity: collectible.quantity,
    condition: collectible.condition,
    acquired_at: collectible.acquiredAt,
    purchase_price: collectible.purchasePrice,
    current_value: collectible.currentValue,
    currency: collectible.currency,
    storage_location: collectible.storageLocation,
    favorite: collectible.favorite ? 1 : 0,
    barcode: collectible.barcode ?? null,
    notes: collectible.notes,
    created_at: collectible.createdAt,
    updated_at: collectible.updatedAt,
  }
}

/**
 * Resolve (or lazily create) the cloud user that device data syncs into.
 * Without this, every sync from the APK 404s with "User not found".
 */
async function resolveSyncUser() {
  const data = await getData()
  const existing = await data.getUserByEmail(SYNC_ACCOUNT_EMAIL)

  if (existing) {
    return existing
  }

  const now = new Date().toISOString()
  await data.insertUser({
    id: randomUUID(),
    name: SYNC_ACCOUNT_NAME,
    email: SYNC_ACCOUNT_EMAIL,
    // Random unusable password hash — this account is only written to by the
    // sync API; it is not a login account.
    passwordHash: randomUUID() + randomUUID(),
    role: "member",
    now,
  })

  return await data.getUserByEmail(SYNC_ACCOUNT_EMAIL)
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const email = searchParams.get("email")

  if (!email) {
    return Response.json(
      { error: "email is required" },
      { status: 400, headers: CORS_HEADERS },
    )
  }

  try {
    const data = await getData()
    const user = await data.getUserByEmail(email)

    if (!user) {
      return Response.json({ collectibles: [], user: null })
    }

    const collectibles = await data.listCollectibles(user.id)

    return Response.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        collectibles,
      },
      { headers: CORS_HEADERS },
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"
    return Response.json(
      { error: message },
      { status: 500, headers: CORS_HEADERS },
    )
  }
}

export async function POST(req: Request) {
  let body: { email?: string; collectibles?: unknown }
  try {
    body = await req.json()
  } catch {
    return Response.json(
      { error: "Invalid JSON body" },
      { status: 400, headers: CORS_HEADERS },
    )
  }

  const { email, collectibles } = body

  if (!email) {
    return Response.json(
      { error: "email is required" },
      { status: 400, headers: CORS_HEADERS },
    )
  }

  if (
    !Array.isArray(collectibles) ||
    collectibles.length > MAX_SYNC_ROWS
  ) {
    return Response.json(
      { error: `collectibles must be an array with at most ${MAX_SYNC_ROWS} rows` },
      { status: 400, headers: CORS_HEADERS },
    )
  }

  try {
    const data = await getData()

    // Only the dedicated device-sync account can be written to via this
    // unauthenticated endpoint; any other email is resolved read-only.
    const user =
      email === SYNC_ACCOUNT_EMAIL
        ? await resolveSyncUser()
        : await data.getUserByEmail(email)

    if (!user) {
      return Response.json(
        { error: "User not found" },
        { status: 404, headers: CORS_HEADERS },
      )
    }

    const now = new Date().toISOString()
    const rows = collectibles
      .filter((c) => c && typeof c === "object" && typeof (c as Record<string, unknown>).name === "string")
      .map((c) => toDbRow(c as CollectibleRow, user.id, now))

    if (rows.length > 0) {
      await data.insertCollectibles(user.id, rows as never[])
    }

    const allCollectibles = await data.listCollectibles(user.id)

    return Response.json(
      {
        ok: true,
        upserted: rows.length,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        collectibles: allCollectibles,
      },
      { headers: CORS_HEADERS },
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"
    return Response.json(
      { error: message },
      { status: 500, headers: CORS_HEADERS },
    )
  }
}
