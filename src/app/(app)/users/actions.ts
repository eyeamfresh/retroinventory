"use server"

import { revalidatePath } from "next/cache"

import { requireAdmin } from "@/lib/auth"
import { getData } from "@/lib/data"
import {
  cancelPendingInvite,
  createPendingUser,
  removePendingByEmail,
  resendPendingInvite,
} from "@/lib/verification"
import { inviteSchema } from "@/lib/validators"

export type UserActionResult = {
  ok: boolean
  error?: string
  delivered?: boolean
  verifyUrl?: string
}

export type InviteState = {
  ok?: boolean
  error?: string
  delivered?: boolean
  email?: string
  verifyUrl?: string
  warning?: string
}

export async function inviteUser(
  _previousState: InviteState,
  formData: FormData,
): Promise<InviteState> {
  await requireAdmin()
  const parsed = inviteSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role") === "admin" ? "admin" : "member",
  })

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your details." }
  }

  const data = await getData()

  if (await data.getUserByEmail(parsed.data.email)) {
    return { ok: false, error: "An account already exists for this email." }
  }

  if (await data.hasPendingInvite(parsed.data.email)) {
    return { ok: false, error: "This email already has a pending invite." }
  }

  const result = await createPendingUser(parsed.data)
  revalidatePath("/users")

  return {
    ok: true,
    delivered: result.delivered,
    email: parsed.data.email,
    verifyUrl: result.delivered ? undefined : result.verifyUrl,
    warning: result.error,
  }
}

export async function resendInviteAction(
  formData: FormData,
): Promise<UserActionResult> {
  await requireAdmin()
  const id = String(formData.get("id") ?? "")
  const result = await resendPendingInvite(id)
  revalidatePath("/users")

  return {
    ok: result.ok,
    error: result.error,
    delivered: result.delivered,
    verifyUrl: result.verifyUrl,
  }
}

export async function cancelInviteAction(
  formData: FormData,
): Promise<UserActionResult> {
  await requireAdmin()
  const id = String(formData.get("id") ?? "")
  const result = await cancelPendingInvite(id)
  revalidatePath("/users")
  return result
}

export async function removeUserAction(
  formData: FormData,
): Promise<UserActionResult> {
  const admin = await requireAdmin()
  const id = String(formData.get("id") ?? "")

  if (id === admin.id) {
    return { ok: false, error: "You cannot delete your own account here." }
  }

  const data = await getData()
  const target = await data.getUserById(id)

  if (!target) {
    return { ok: false, error: "That account no longer exists." }
  }

  if (target.role === "admin" && (await data.countAdmins()) <= 1) {
    return { ok: false, error: "The last admin account cannot be deleted." }
  }

  await data.deleteSessionsForUser(id)
  await data.deleteUser(id)
  await removePendingByEmail(target.email)
  revalidatePath("/users")

  return { ok: true }
}
