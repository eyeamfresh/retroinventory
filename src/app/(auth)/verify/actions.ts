"use server"

import { randomUUID } from "node:crypto"
import { redirect } from "next/navigation"

import { createSession } from "@/lib/auth"
import { getData } from "@/lib/data"
import { hashPassword } from "@/lib/password"
import { consumeInviteToken, deletePendingUser } from "@/lib/verification"
import { completeVerificationSchema } from "@/lib/validators"

export type VerifyState = {
  error?: string
}

export async function verifyAction(
  _previousState: VerifyState,
  formData: FormData,
): Promise<VerifyState> {
  const parsed = completeVerificationSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your details." }
  }

  if (parsed.data.password !== String(formData.get("confirmPassword") ?? "")) {
    return { error: "The passwords do not match." }
  }

  const pending = await consumeInviteToken(parsed.data.token)

  if (!pending) {
    return { error: "This invite link is invalid or has expired." }
  }

  const data = await getData()
  const existing = await data.getUserByEmail(pending.email)

  if (existing) {
    await deletePendingUser(pending.id)
    return { error: "This account already exists. Try signing in instead." }
  }

  const userId = randomUUID()
  const now = new Date().toISOString()

  await data.insertUser({
    id: userId,
    name: pending.name,
    email: pending.email,
    passwordHash: await hashPassword(parsed.data.password),
    role: pending.role,
    now,
  })
  await deletePendingUser(pending.id)
  await createSession(userId)

  redirect("/")
}
