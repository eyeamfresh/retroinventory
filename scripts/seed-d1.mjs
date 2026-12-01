/**
 * Seed (or reset) the admin account in the RetroVault collectibles D1
 * database, using the same PBKDF2 hashing as the app.
 *
 * Usage:  node scripts/seed-d1.mjs --local
 *         node scripts/seed-d1.mjs --remote
 *         node scripts/seed-d1.mjs --remote --reset-password some@email
 *
 * Email/password come from ADMIN_EMAIL / ADMIN_PASSWORD env vars, defaulting
 * to admin@collectibles.local / admin1234.
 */

import { webcrypto } from "node:crypto"
import { execSync } from "node:child_process"

const args = process.argv.slice(2)
const target = args.includes("--remote") ? "remote" : "local"
const resetIndex = args.indexOf("--reset-password")
const resetEmail = resetIndex !== -1 ? args[resetIndex + 1] : null

const KEY_LENGTH = 64
const ITERATIONS = 25_000

async function pbkdf2Hash(password) {
  const salt = webcrypto.getRandomValues(new Uint8Array(16))
  const key = await webcrypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  )
  const bits = await webcrypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations: ITERATIONS,
    },
    key,
    KEY_LENGTH * 8,
  )

  const saltHex = Buffer.from(salt).toString("hex")
  const hashHex = Buffer.from(new Uint8Array(bits)).toString("hex")

  return `pbkdf2:sha256:${ITERATIONS}:${saltHex}:${hashHex}`
}

function runWrangler(sql) {
  execSync(
    `npx wrangler d1 execute collectibles ${target === "remote" ? "--remote" : "--local"} --command "${sql.replace(/"/g, '\\"')}" --yes`,
    { stdio: "inherit", shell: true },
  )
}

const email = (process.env.ADMIN_EMAIL ?? "admin@collectibles.local").replace(/'/g, "''")
const name = (process.env.ADMIN_NAME ?? "Admin").replace(/'/g, "''")
const password = process.env.ADMIN_PASSWORD ?? "admin1234"

const hash = await pbkdf2Hash(password)

if (resetEmail) {
  const safeEmail = resetEmail.replace(/'/g, "''")
  console.log(`Resetting password for ${safeEmail} (${target})...`)
  runWrangler(
    `UPDATE users SET password_hash = '${hash.replace(/'/g, "''")}', updated_at = datetime('now') WHERE lower(email) = lower('${safeEmail}')`,
  )
  console.log(`Password reset to: ${password}`)
} else {
  console.log(`Seeding ${target} D1 (admin: ${email})...`)
  runWrangler(
    `INSERT OR IGNORE INTO users (id, name, email, password_hash, role, created_at, updated_at) VALUES (lower(hex(randomblob(16))), '${name}', '${email}', '${hash.replace(/'/g, "''")}', 'admin', datetime('now'), datetime('now'))`,
  )

}

console.log("Done.")
