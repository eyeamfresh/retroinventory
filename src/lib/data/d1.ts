import "server-only"

import type {
  CollectibleRow,
  CollectibleStatsData,
  DataDriver,
  NewCollectible,
  NewPendingUser,
  NewSession,
  NewUser,
  PendingRow,
  UpdateCollectible,
  UserRow,
} from "./types"

type BoundStatement = {
  first: <T>() => Promise<T | null>
  all: <T>() => Promise<{ results: T[] }>
  run: () => Promise<{ meta: { changes?: number } }>
}

type D1Database = {
  prepare: (sql: string) => BoundStatement & {
    bind: (...params: unknown[]) => BoundStatement
  }
  batch: (statements: unknown[]) => Promise<unknown[]>
}

type CollectibleDbRow = Omit<CollectibleRow, "image" | "barcode" | "favorite"> & {
  image: string | null
  barcode: string | null
  favorite: number
}

function toPlainCollectible(row: CollectibleDbRow): CollectibleRow {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    image: row.image ?? null,
    description: row.description,
    quantity: Number(row.quantity),
    condition: row.condition,
    acquiredAt: row.acquiredAt,
    purchasePrice:
      row.purchasePrice === null || row.purchasePrice === undefined
        ? null
        : Number(row.purchasePrice),
    currentValue:
      row.currentValue === null || row.currentValue === undefined
        ? null
        : Number(row.currentValue),
    currency: row.currency,
    storageLocation: row.storageLocation,
    favorite: row.favorite === 1,
    barcode: row.barcode ?? null,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

const COLLECTIBLE_SELECT = `
  SELECT id, name, category, image, description, quantity, condition,
         acquired_at AS acquiredAt, purchase_price AS purchasePrice,
         current_value AS currentValue, currency, storage_location AS storageLocation,
         favorite, barcode, notes, created_at AS createdAt, updated_at AS updatedAt
  FROM collectibles WHERE user_id = ?`

/** Chunk an array of bound statements so each batch stays well within
 * D1's per-batch statement limits. */
function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []

  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size))
  }

  return out
}

export function createD1Driver(db: D1Database): DataDriver {
  return {
    kind: "d1",

    async getUserByEmail(email) {
      const row = await db
        .prepare(
          `SELECT id, name, email, password_hash AS passwordHash, role, avatar,
                  created_at AS createdAt, updated_at AS updatedAt
           FROM users WHERE lower(email) = lower(?)`,
        )
        .bind(email)
        .first<UserRow & { passwordHash: string }>()

      return row ?? null
    },

    async getUserById(id) {
      const row = await db
        .prepare(
          `SELECT id, name, email, role, avatar, created_at AS createdAt,
                  updated_at AS updatedAt
           FROM users WHERE id = ?`,
        )
        .bind(id)
        .first<UserRow>()

      return row ?? null
    },

    async insertUser(user: NewUser) {
      await db
        .prepare(
          `INSERT INTO users (id, name, email, password_hash, role, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          user.id,
          user.name,
          user.email,
          user.passwordHash,
          user.role,
          user.now,
          user.now,
        )
        .run()
    },

    async deleteUser(id) {
      // Sessions are removed explicitly (D1 has no FK cascade guarantee
      // across older schemas).
      await db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id).run()
      await db.prepare("DELETE FROM users WHERE id = ?").bind(id).run()
    },

    async deleteSessionsForUser(id) {
      await db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id).run()
    },

    async listUsers() {
      const { results } = await db
        .prepare(
          `SELECT id, name, email, role, avatar, created_at AS createdAt,
                  updated_at AS updatedAt
           FROM users ORDER BY created_at ASC`,
        )
        .all<UserRow>()

      return results
    },

    async countAdmins() {
      const row = await db
        .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'")
        .bind()
        .first<{ count: number }>()

      return Number(row?.count ?? 0)
    },

    async insertSession(session: NewSession) {
      await db
        .prepare(
          `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(
          session.id,
          session.userId,
          session.tokenHash,
          session.expiresAt,
          session.now,
        )
        .run()
    },

    async findSessionUser(tokenHash) {
      const row = await db
        .prepare(
          `SELECT u.id, u.name, u.email, u.role, u.avatar,
                  u.created_at AS createdAt, u.updated_at AS updatedAt
           FROM sessions s
           JOIN users u ON u.id = s.user_id
           WHERE s.token_hash = ? AND s.expires_at > ?`,
        )
        .bind(tokenHash, new Date().toISOString())
        .first<UserRow>()

      return row ?? null
    },

    async deleteSessionByTokenHash(tokenHash) {
      await db
        .prepare("DELETE FROM sessions WHERE token_hash = ?")
        .bind(tokenHash)
        .run()
    },

    async insertPendingUser(pending: NewPendingUser) {
      await db.prepare("DELETE FROM pending_users WHERE email = ?").bind(pending.email).run()
      await db
        .prepare(
          `INSERT INTO pending_users (id, name, email, role, token_hash, expires_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          pending.id,
          pending.name,
          pending.email,
          pending.role,
          pending.tokenHash,
          pending.expiresAt,
          pending.now,
        )
        .run()
    },

    async deletePendingByEmail(email) {
      await db.prepare("DELETE FROM pending_users WHERE email = ?").bind(email).run()
    },

    async deletePendingById(id) {
      await db.prepare("DELETE FROM pending_users WHERE id = ?").bind(id).run()
    },

    async listPendingUsers() {
      const { results } = await db
        .prepare(
          `SELECT id, name, email, role, created_at AS createdAt,
                  expires_at AS expiresAt
           FROM pending_users ORDER BY created_at DESC`,
        )
        .all<PendingRow>()

      return results
    },

    async getPendingByTokenHash(tokenHash) {
      const row = await db
        .prepare(
          `SELECT id, name, email, role, created_at AS createdAt,
                  expires_at AS expiresAt
           FROM pending_users WHERE token_hash = ?`,
        )
        .bind(tokenHash)
        .first<PendingRow>()

      return row ?? null
    },

    async hasPendingInvite(email) {
      const row = await db
        .prepare("SELECT 1 AS one FROM pending_users WHERE lower(email) = lower(?)")
        .bind(email)
        .first<{ one: number }>()

      return Boolean(row)
    },

    async listCollectibles(userId) {
      const { results } = await db
        .prepare(`${COLLECTIBLE_SELECT} ORDER BY name ASC`)
        .bind(userId)
        .all<CollectibleDbRow>()

      return results.map(toPlainCollectible)
    },

    async getCollectibleById(userId, id) {
      const row = await db
        .prepare(`${COLLECTIBLE_SELECT} AND id = ?`)
        .bind(userId, id)
        .first<CollectibleDbRow>()

      return row ? toPlainCollectible(row) : null
    },

    async findCollectibleByCode(userId, code) {
      const trimmed = code.trim()

      if (!trimmed) {
        return null
      }

      const row = await db
        .prepare(`${COLLECTIBLE_SELECT} AND lower(barcode) = ? LIMIT 1`)
        .bind(userId, trimmed.toLowerCase())
        .first<CollectibleDbRow>()

      return row ? toPlainCollectible(row) : null
    },

    async getCollectibleStats(userId): Promise<CollectibleStatsData> {
      const row = await db
        .prepare(
          `SELECT
             COUNT(*) AS count,
             COALESCE(SUM(current_value), 0) AS totalValue,
             COUNT(DISTINCT CASE WHEN category != '' THEN category END) AS categories
           FROM collectibles WHERE user_id = ?`,
        )
        .bind(userId)
        .first<{ count: number; totalValue: number; categories: number }>()

      return {
        count: Number(row?.count ?? 0),
        totalValue: Number(row?.totalValue ?? 0),
        categories: Number(row?.categories ?? 0),
      }
    },

    async insertCollectible(userId, collectible: NewCollectible) {
      await db
        .prepare(
          `INSERT INTO collectibles (
            id, user_id, name, category, image, description, quantity, condition,
            acquired_at, purchase_price, current_value, currency, storage_location,
            favorite, barcode, notes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          collectible.id,
          userId,
          collectible.name,
          collectible.category,
          collectible.image,
          collectible.description,
          collectible.quantity,
          collectible.condition,
          collectible.acquiredAt,
          collectible.purchasePrice,
          collectible.currentValue,
          collectible.currency,
          collectible.storageLocation,
          collectible.favorite ? 1 : 0,
          collectible.barcode,
          collectible.notes,
          collectible.now,
          collectible.now,
        )
        .run()
    },

    async insertCollectibles(userId, collectibles: NewCollectible[]) {
      const sql = `INSERT INTO collectibles (
        id, user_id, name, category, image, description, quantity, condition,
        acquired_at, purchase_price, current_value, currency, storage_location,
        favorite, barcode, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`

      for (const group of chunk(collectibles, 20)) {
        const statements = group.map((collectible) =>
          db
            .prepare(sql)
            .bind(
              collectible.id,
              userId,
              collectible.name,
              collectible.category,
              collectible.image,
              collectible.description,
              collectible.quantity,
              collectible.condition,
              collectible.acquiredAt,
              collectible.purchasePrice,
              collectible.currentValue,
              collectible.currency,
              collectible.storageLocation,
              collectible.favorite ? 1 : 0,
              collectible.barcode,
              collectible.notes,
              collectible.now,
              collectible.now,
            ),
        )

        await db.batch(statements)
      }
    },

    async updateCollectible(userId, update: UpdateCollectible) {
      const result = await db
        .prepare(
          `UPDATE collectibles SET
            name = ?, category = ?, image = ?, description = ?,
            quantity = ?, condition = ?, acquired_at = ?, purchase_price = ?,
            current_value = ?, currency = ?, storage_location = ?,
            favorite = ?, barcode = ?, notes = ?, updated_at = ?
           WHERE user_id = ? AND id = ?`,
        )
        .bind(
          update.name,
          update.category,
          update.image,
          update.description,
          update.quantity,
          update.condition,
          update.acquiredAt,
          update.purchasePrice,
          update.currentValue,
          update.currency,
          update.storageLocation,
          update.favorite ? 1 : 0,
          update.barcode,
          update.notes,
          update.now,
          userId,
          update.id,
        )
        .run()

      return Number(result.meta.changes ?? 0)
    },

    async updateCollectibleQuantity(userId, id, quantity, now) {
      const result = await db
        .prepare("UPDATE collectibles SET quantity = ?, updated_at = ? WHERE user_id = ? AND id = ?")
        .bind(quantity, now, userId, id)
        .run()

      return Number(result.meta.changes ?? 0)
    },

    async setCollectibleFavorite(userId, id, favorite, now) {
      const result = await db
        .prepare("UPDATE collectibles SET favorite = ?, updated_at = ? WHERE user_id = ? AND id = ?")
        .bind(favorite ? 1 : 0, now, userId, id)
        .run()

      return Number(result.meta.changes ?? 0)
    },

    async setCollectibleBarcode(userId, id, barcode, now) {
      await db
        .prepare("UPDATE collectibles SET barcode = ?, updated_at = ? WHERE user_id = ? AND id = ?")
        .bind(barcode, now, userId, id)
        .run()
    },

    async deleteCollectible(userId, id) {
      const result = await db
        .prepare("DELETE FROM collectibles WHERE user_id = ? AND id = ?")
        .bind(userId, id)
        .run()

      return Number(result.meta.changes ?? 0)
    },

    async deleteCollectibles(userId, ids) {
      let deleted = 0

      for (const group of chunk(ids, 50)) {
        const statements = group.map((id) =>
          db.prepare("DELETE FROM collectibles WHERE user_id = ? AND id = ?").bind(userId, id),
        )

        const results = (await db.batch(statements)) as Array<{
          meta?: { changes?: number }
        }>

        results.forEach((result) => {
          deleted += Number(result.meta?.changes ?? 0)
        })
      }

      return deleted
    },

    async updateUserProfile(userId, name, avatar, now) {
      await db
        .prepare("UPDATE users SET name = ?, avatar = ?, updated_at = ? WHERE id = ?")
        .bind(name, avatar, now, userId)
        .run()
    },

    async updateUserPassword(userId, passwordHash, now) {
      await db
        .prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
        .bind(passwordHash, now, userId)
        .run()
    },
  }
}
