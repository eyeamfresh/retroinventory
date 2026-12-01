import "server-only"

import { createHash, randomBytes, randomUUID } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { getData } from "./data"
import { verifyPassword } from "./password"
import type { User } from "./types"

const SESSION_COOKIE = "retrovault_session"
const SESSION_DAYS = 30

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex")
  const now = new Date().toISOString()
  const data = await getData()

  await data.insertSession({
    id: randomUUID(),
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(
      Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
    ).toISOString(),
    now,
  })

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  })
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value

  if (!token) {
    return null
  }

  const data = await getData()
  const row = await data.findSessionUser(hashToken(token))

  return row ?? null
}

export async function requireUser() {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/login")
  }

  return user
}

export async function requireAdmin() {
  const user = await requireUser()

  if (user.role !== "admin") {
    redirect("/")
  }

  return user
}

export async function login(email: string, password: string) {
  const data = await getData()
  const user = await data.getUserByEmail(email)

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return null
  }

  await createSession(user.id)

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export async function logout() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value

  if (token) {
    const data = await getData()
    await data.deleteSessionByTokenHash(
      createHash("sha256").update(token).digest("hex"),
    )
  }

  cookieStore.delete(SESSION_COOKIE)
}
