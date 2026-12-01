"use server"

import { redirect } from "next/navigation"

import { login, logout } from "@/lib/auth"
import { hasPendingInvite } from "@/lib/verification"
import { loginSchema } from "@/lib/validators"

export type LoginState = {
  error?: string
}

export async function loginAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your details." }
  }

  const user = await login(parsed.data.email, parsed.data.password)

  if (!user) {
    if (await hasPendingInvite(parsed.data.email)) {
      return {
        error:
          "This email has a pending invite. Use its verification link to finish creating your account before signing in.",
      }
    }
    return { error: "Invalid email or password." }
  }

  redirect("/")
}

export async function logoutAction() {
  await logout()
  redirect("/login")
}
