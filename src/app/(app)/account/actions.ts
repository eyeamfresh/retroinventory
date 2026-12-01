"use server"

import { revalidatePath } from "next/cache"

import { requireUser } from "@/lib/auth"
import { getData } from "@/lib/data"
import { hashPassword, verifyPassword } from "@/lib/password"

export type ProfileState = { ok: boolean; error?: string } | null
export type PasswordState = { ok: boolean; error?: string } | null

const MAX_AVATAR_CHARS = 300_000
const AVATAR_PATTERN = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/

function revalidateEverything() {
  revalidatePath("/account")
  // The header avatar/name live in the root layout.
  revalidatePath("/", "layout")
}

export async function updateProfile(
  _previousState: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const user = await requireUser()
  const data = await getData()

  const name = String(formData.get("name") ?? "").trim()

  if (name.length < 1 || name.length > 120) {
    return { ok: false, error: "Name must be between 1 and 120 characters." }
  }

  let avatar: string | null

  if (formData.has("avatar")) {
    const raw = String(formData.get("avatar") ?? "").trim()
    avatar = raw || null
  } else {
    const current = await data.getUserById(user.id)
    avatar = current?.avatar ?? null
  }

  if (avatar !== null) {
    if (!AVATAR_PATTERN.test(avatar) || avatar.length > MAX_AVATAR_CHARS) {
      return {
        ok: false,
        error: "That image is not supported. Use a small PNG, JPEG, or WebP.",
      }
    }
  }

  await data.updateUserProfile(user.id, name, avatar, new Date().toISOString())

  revalidateEverything()

  return { ok: true }
}

export async function changePassword(
  _previousState: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const user = await requireUser()
  const data = await getData()

  const current = String(formData.get("currentPassword") ?? "")
  const next = String(formData.get("newPassword") ?? "")
  const confirm = String(formData.get("confirmPassword") ?? "")

  if (next.length < 8) {
    return { ok: false, error: "New password must be at least 8 characters." }
  }

  if (next !== confirm) {
    return { ok: false, error: "The new passwords do not match." }
  }

  const stored = await data.getUserByEmail(user.email)

  if (!stored || !(await verifyPassword(current, stored.passwordHash))) {
    return { ok: false, error: "Your current password is incorrect." }
  }

  if (await verifyPassword(next, stored.passwordHash)) {
    return { ok: false, error: "The new password must be different." }
  }

  await data.updateUserPassword(
    user.id,
    await hashPassword(next),
    new Date().toISOString(),
  )

  revalidatePath("/account")

  return { ok: true }
}
