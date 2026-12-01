import "server-only"

import { createHash, randomBytes, randomUUID } from "node:crypto"

import { envValue } from "./env"
import { getData } from "./data"
import type { PendingRow } from "./data"
import { sendInviteEmail } from "./mailer"

const INVITE_HOURS = 48

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

function expiry() {
  return new Date(Date.now() + INVITE_HOURS * 60 * 60 * 1000).toISOString()
}

function baseUrl() {
  // APP_URL is a wrangler `var` on the deployed worker and comes from
  // .env.local / the shell during local development.
  return (
    envValue("APP_URL") ??
    envValue("NEXT_PUBLIC_APP_URL") ??
    "http://localhost:3000"
  )
}

/**
 * Create (or refresh) a pending invite and email its verification link.
 * Returns whether the email was actually delivered; when SMTP is not
 * configured the caller can show the link to the inviting admin instead.
 */
export async function createPendingUser(options: {
  name: string
  email: string
  role: "admin" | "member"
}): Promise<{ delivered: boolean; verifyUrl?: string; error?: string }> {
  const { name, email, role } = options
  const token = randomBytes(32).toString("hex")
  const data = await getData()

  await data.insertPendingUser({
    id: randomUUID(),
    name,
    email,
    role,
    tokenHash: hashToken(token),
    expiresAt: expiry(),
    now: new Date().toISOString(),
  })

  const verifyUrl = `${baseUrl()}/verify?token=${token}`
  const mail = await sendInviteEmail({ to: email, name, verifyUrl })

  return { delivered: mail.delivered, verifyUrl, error: mail.error }
}

export type PendingUser = PendingRow & { expired: boolean }

export async function listPendingUsers(): Promise<PendingUser[]> {
  const data = await getData()

  return (await data.listPendingUsers()).map((row) => ({
    ...row,
    expired: row.expiresAt <= new Date().toISOString(),
  }))
}

export async function resendPendingInvite(
  id: string,
): Promise<{ ok: boolean; delivered?: boolean; verifyUrl?: string; error?: string }> {
  const data = await getData()
  const pending = (await data.listPendingUsers()).find((p) => p.id === id)

  if (!pending) {
    return { ok: false, error: "This invite no longer exists." }
  }

  const result = await createPendingUser({
    name: pending.name,
    email: pending.email,
    role: pending.role,
  })

  return {
    ok: true,
    delivered: result.delivered,
    verifyUrl: result.verifyUrl,
    error: result.error,
  }
}

export async function cancelPendingInvite(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  const data = await getData()

  await data.deletePendingById(id)

  return { ok: true }
}

export async function removePendingByEmail(email: string) {
  const data = await getData()

  await data.deletePendingByEmail(email)
}

export async function hasPendingInvite(email: string): Promise<boolean> {
  const data = await getData()

  return data.hasPendingInvite(email)
}

/**
 * Consume a verification token: returns the pending person when the token
 * is valid and unexpired, or null otherwise.
 */
export async function consumeInviteToken(token: string): Promise<{
  id: string
  name: string
  email: string
  role: "admin" | "member"
} | null> {
  const trimmed = token.trim()

  if (!trimmed) {
    return null
  }

  const data = await getData()
  const row = await data.getPendingByTokenHash(hashToken(trimmed))

  if (!row) {
    return null
  }

  if (row.expiresAt <= new Date().toISOString()) {
    return null
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
  }
}

export async function deletePendingUser(id: string) {
  const data = await getData()

  await data.deletePendingById(id)
}
