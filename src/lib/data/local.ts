import "server-only"

import { randomUUID } from "node:crypto"
import { mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { DatabaseSync } from "node:sqlite"

import { hashPassword } from "../password"
import type { CollectibleRow, DataDriver, PendingRow, UserWithPassword, UserRow } from "./types"

void hashPassword

type CollectibleDbRow = CollectibleRow

const globalForLocal = globalThis as unknown as {
  __freshstockAccountsDb?: DatabaseSync
  __freshstockCollectibleDbs?: Map<string, DatabaseSync>
}

function dataDirectory() {
  const databasePath =
    process.env.DATABASE_PATH ?? join(process.cwd(), "data", "collectibles.db")

  return dirname(databasePath)
}

function ensureCollectiblesSchema(database: DatabaseSync) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS collectibles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT '',
      image TEXT,
      description TEXT NOT NULL DEFAULT '',
      quantity INTEGER NOT NULL DEFAULT 1,
      condition TEXT NOT NULL DEFAULT '',
      acquired_at TEXT,
      purchase_price REAL,
      current_value REAL,
      currency TEXT NOT NULL DEFAULT 'USD',
      storage_location TEXT NOT NULL DEFAULT '',
      favorite INTEGER NOT NULL DEFAULT 0,
      barcode TEXT,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_collectibles_user_barcode
      ON collectibles(user_id, barcode);
    CREATE INDEX IF NOT EXISTS idx_collectibles_user ON collectibles(user_id);
    CREATE INDEX IF NOT EXISTS idx_collectibles_category
      ON collectibles(user_id, category);
    CREATE INDEX IF NOT EXISTS idx_collectibles_name ON collectibles(user_id, name);
  `)
}

function ensureAccountsSchema(database: DatabaseSync) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
      avatar TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pending_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_pending_email ON pending_users(email);
  `)

  // Housekeeping for the earlier accounts schema (no-op on fresh databases).
  try {
    database.exec("ALTER TABLE users ADD COLUMN avatar TEXT")
  } catch {
    // Column already exists.
  }
}

function getAccountsDb(): DatabaseSync {
  if (globalForLocal.__freshstockAccountsDb) {
    return globalForLocal.__freshstockAccountsDb
  }

  const databasePath = join(dataDirectory(), "collectibles.db")

  mkdirSync(dataDirectory(), { recursive: true })

  const database = new DatabaseSync(databasePath)
  database.exec("PRAGMA journal_mode = WAL")
  database.exec("PRAGMA foreign_keys = ON")
  database.exec("PRAGMA busy_timeout = 5000")

  ensureAccountsSchema(database)
  globalForLocal.__freshstockAccountsDb = database

  return database
}

/** Seed the workspace admin when the accounts database has no users. */
export async function ensureLocalSeed() {
  const accounts = getAccountsDb()

  const existing = accounts
    .prepare("SELECT COUNT(*) AS count FROM users")
    .get() as { count: number } | undefined

  if (!existing || Number(existing.count) === 0) {
    const now = new Date().toISOString()
    const email = process.env.ADMIN_EMAIL ?? "admin@collectibles.local"
    const password = process.env.ADMIN_PASSWORD ?? "admin1234"

    accounts
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'admin', ?, ?)`,
      )
      .run(randomUUID(), "Admin", email, await hashPassword(password), now, now)
  }
}

function getUserDb(userId: string): DatabaseSync {
  const cache = (globalForLocal.__freshstockCollectibleDbs ??= new Map())

  const cached = cache.get(userId)

  if (cached) {
    return cached
  }

  const directory = join(dataDirectory(), "collectibles")

  mkdirSync(directory, { recursive: true })

  const database = new DatabaseSync(join(directory, `${userId}.db`))
  database.exec("PRAGMA journal_mode = WAL")
  database.exec("PRAGMA foreign_keys = ON")
  database.exec("PRAGMA busy_timeout = 5000")

  ensureCollectiblesSchema(database)

  cache.set(userId, database)

  return database
}

function toPlainCollectible(row: CollectibleDbRow): CollectibleRow {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    image: row.image,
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
    favorite: Number(row.favorite) === 1,
    barcode: row.barcode ?? null,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

const COLLECTIBLE_SELECT = `
  SELECT
    id, name, category, image, description, quantity, condition,
    acquired_at AS acquiredAt, purchase_price AS purchasePrice,
    current_value AS currentValue, currency, storage_location AS storageLocation,
    favorite, barcode, notes, created_at AS createdAt, updated_at AS updatedAt
  FROM collectibles`

export function createLocalDriver(): DataDriver {
  return {
    kind: "local",

    async getUserByEmail(email) {
      const row = getAccountsDb()
        .prepare(
          `SELECT id, name, email, password_hash AS passwordHash, role,
                  avatar, created_at AS createdAt, updated_at AS updatedAt
           FROM users WHERE lower(email) = lower(?)`,
        )
        .get(email) as unknown as UserWithPassword | undefined

      // node:sqlite returns null-prototype rows; normalize so the values can
      // cross the server/client boundary.
      return row ? { ...row } : null
    },

    async getUserById(id) {
      const row = getAccountsDb()
        .prepare(
          `SELECT id, name, email, role, avatar, created_at AS createdAt,
                  updated_at AS updatedAt
           FROM users WHERE id = ?`,
        )
        .get(id) as unknown as UserRow | undefined

      return row ? { ...row } : null
    },

    async insertUser(user) {
      getAccountsDb()
        .prepare(
          `INSERT INTO users (id, name, email, password_hash, role, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          user.id,
          user.name,
          user.email,
          user.passwordHash,
          user.role,
          user.now,
          user.now,
        )
    },

    async deleteUser(id) {
      getAccountsDb().prepare("DELETE FROM sessions WHERE user_id = ?").run(id)
      getAccountsDb().prepare("DELETE FROM users WHERE id = ?").run(id)

      // Remove the user's private collectible database and cached handle.
      const cache = globalForLocal.__freshstockCollectibleDbs
      cache?.get(id)?.close()
      cache?.delete(id)

      const { rmSync } = await import("node:fs")
      rmSync(join(dataDirectory(), "collectibles", `${id}.db`), { force: true })
    },

    async deleteSessionsForUser(id) {
      getAccountsDb().prepare("DELETE FROM sessions WHERE user_id = ?").run(id)
    },

    async listUsers() {
      const rows = getAccountsDb()
        .prepare(
          `SELECT id, name, email, role, avatar, created_at AS createdAt,
                  updated_at AS updatedAt
           FROM users ORDER BY created_at ASC`,
        )
        .all() as unknown as UserRow[]

      // node:sqlite returns null-prototype rows; normalize so the array can
      // be passed to client components (otherwise Next.js 500s on /users).
      return rows.map((row) => ({ ...row }))
    },

    async countAdmins() {
      const row = getAccountsDb()
        .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'")
        .get() as { count: number } | undefined

      return Number(row?.count ?? 0)
    },

    async insertSession(session) {
      getAccountsDb()
        .prepare(
          `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .run(
          session.id,
          session.userId,
          session.tokenHash,
          session.expiresAt,
          session.now,
        )
    },

    async findSessionUser(tokenHash) {
      const row = getAccountsDb()
        .prepare(
          `SELECT u.id, u.name, u.email, u.role, u.avatar,
                  u.created_at AS createdAt, u.updated_at AS updatedAt
           FROM sessions s
           JOIN users u ON u.id = s.user_id
           WHERE s.token_hash = ?
             AND s.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
        )
        .get(tokenHash) as unknown as UserRow | undefined

      return row ? { ...row } : null
    },

    async deleteSessionByTokenHash(tokenHash) {
      getAccountsDb()
        .prepare("DELETE FROM sessions WHERE token_hash = ?")
        .run(tokenHash)
    },

    async insertPendingUser(pending) {
      const accounts = getAccountsDb()

      accounts.prepare("DELETE FROM pending_users WHERE email = ?").run(pending.email)
      accounts
        .prepare(
          `INSERT INTO pending_users (id, name, email, role, token_hash, expires_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          pending.id,
          pending.name,
          pending.email,
          pending.role,
          pending.tokenHash,
          pending.expiresAt,
          pending.now,
        )
    },

    async deletePendingByEmail(email) {
      getAccountsDb().prepare("DELETE FROM pending_users WHERE email = ?").run(email)
    },

    async deletePendingById(id) {
      getAccountsDb().prepare("DELETE FROM pending_users WHERE id = ?").run(id)
    },

    async listPendingUsers() {
      const rows = getAccountsDb()
        .prepare(
          `SELECT id, name, email, role, created_at AS createdAt,
                  expires_at AS expiresAt
           FROM pending_users ORDER BY created_at DESC`,
        )
        .all() as unknown as PendingRow[]

      return rows
    },

    async getPendingByTokenHash(tokenHash) {
      const row = getAccountsDb()
        .prepare(
          `SELECT id, name, email, role, created_at AS createdAt,
                  expires_at AS expiresAt
           FROM pending_users WHERE token_hash = ?`,
        )
        .get(tokenHash) as unknown as PendingRow | undefined

      return row ? { ...row } : null
    },

    async hasPendingInvite(email) {
      const row = getAccountsDb()
        .prepare("SELECT 1 FROM pending_users WHERE lower(email) = lower(?)")
        .get(email)

      return Boolean(row)
    },

    async listCollectibles(userId) {
      const rows = getUserDb(userId)
        .prepare(`${COLLECTIBLE_SELECT} ORDER BY name ASC`)
        .all() as unknown as CollectibleDbRow[]

      return rows.map(toPlainCollectible)
    },

    async getCollectibleById(userId, id) {
      const row = getUserDb(userId)
        .prepare(`${COLLECTIBLE_SELECT} WHERE id = ?`)
        .get(id) as unknown as CollectibleDbRow | undefined

      return row ? toPlainCollectible(row) : null
    },

    async findCollectibleByCode(userId, code) {
      const trimmed = code.trim()

      if (!trimmed) {
        return null
      }

      const row = getUserDb(userId)
        .prepare(`${COLLECTIBLE_SELECT} WHERE lower(barcode) = ? LIMIT 1`)
        .get(trimmed.toLowerCase()) as unknown as CollectibleDbRow | undefined

      return row ? toPlainCollectible(row) : null
    },

    async getCollectibleStats(userId) {
      const row = getUserDb(userId)
        .prepare(
          `SELECT
             COUNT(*) AS count,
             COALESCE(SUM(current_value), 0) AS totalValue,
             COUNT(DISTINCT CASE WHEN category != '' THEN category END) AS categories
           FROM collectibles`,
        )
        .get() as unknown as
        | { count: number; totalValue: number; categories: number }
        | undefined

      return {
        count: Number(row?.count ?? 0),
        totalValue: Number(row?.totalValue ?? 0),
        categories: Number(row?.categories ?? 0),
      }
    },

    async insertCollectible(userId, collectible) {
      getUserDb(userId)
        .prepare(
          `INSERT INTO collectibles (
            id, user_id, name, category, image, description, quantity, condition,
            acquired_at, purchase_price, current_value, currency, storage_location,
            favorite, barcode, notes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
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
    },

    async insertCollectibles(userId, collectibles) {
      const userDb = getUserDb(userId)
      const insert = userDb.prepare(
        `INSERT INTO collectibles (
          id, user_id, name, category, image, description, quantity, condition,
          acquired_at, purchase_price, current_value, currency, storage_location,
          favorite, barcode, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )

      userDb.exec("BEGIN")

      try {
        for (const collectible of collectibles) {
          insert.run(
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
        }

        userDb.exec("COMMIT")
      } catch (error) {
        userDb.exec("ROLLBACK")
        throw error
      }
    },

    async updateCollectible(userId, update) {
      const result = getUserDb(userId)
        .prepare(
          `UPDATE collectibles SET
            name = ?, category = ?, image = ?, description = ?,
            quantity = ?, condition = ?, acquired_at = ?, purchase_price = ?,
            current_value = ?, currency = ?, storage_location = ?,
            favorite = ?, barcode = ?, notes = ?, updated_at = ?
           WHERE id = ?`,
        )
        .run(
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
          update.id,
        )

      return Number(result.changes)
    },

    async updateCollectibleQuantity(userId, id, quantity, now) {
      const result = getUserDb(userId)
        .prepare("UPDATE collectibles SET quantity = ?, updated_at = ? WHERE id = ?")
        .run(quantity, now, id)

      return Number(result.changes)
    },

    async setCollectibleFavorite(userId, id, favorite, now) {
      const result = getUserDb(userId)
        .prepare("UPDATE collectibles SET favorite = ?, updated_at = ? WHERE id = ?")
        .run(favorite ? 1 : 0, now, id)

      return Number(result.changes)
    },

    async setCollectibleBarcode(userId, id, barcode, now) {
      getUserDb(userId)
        .prepare("UPDATE collectibles SET barcode = ?, updated_at = ? WHERE id = ?")
        .run(barcode, now, id)
    },

    async deleteCollectible(userId, id) {
      const result = getUserDb(userId)
        .prepare("DELETE FROM collectibles WHERE id = ?")
        .run(id)

      return Number(result.changes)
    },

    async deleteCollectibles(userId, ids) {
      const userDb = getUserDb(userId)

      userDb.exec("BEGIN")

      try {
        const del = userDb.prepare("DELETE FROM collectibles WHERE id = ?")
        let deleted = 0

        for (const id of ids) {
          deleted += Number(del.run(id).changes)
        }

        userDb.exec("COMMIT")

        return deleted
      } catch (error) {
        userDb.exec("ROLLBACK")
        throw error
      }
    },

    async updateUserProfile(userId, name, avatar, now) {
      getAccountsDb()
        .prepare("UPDATE users SET name = ?, avatar = ?, updated_at = ? WHERE id = ?")
        .run(name, avatar, now, userId)
    },

    async updateUserPassword(userId, passwordHash, now) {
      getAccountsDb()
        .prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
        .run(passwordHash, now, userId)
    },
  }
}
