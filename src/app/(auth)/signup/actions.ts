"use server"

import { getData } from "@/lib/data"
import { createPendingUser } from "@/lib/verification"
import { inviteSchema } from "@/lib/validators"

export type SignupState = {
  ok?: boolean
  error?: string
  delivered?: boolean
  email?: string
  verifyUrl?: string
  warning?: string
}

export async function requestAccount(
  _previousState: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const parsed = inviteSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: "member",
  })

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your details." }
  }

  const data = await getData()

  if (await data.getUserByEmail(parsed.data.email)) {
    return { ok: false, error: "An account already exists for this email. Try signing in instead." }
  }

  if (await data.hasPendingInvite(parsed.data.email)) {
    return { ok: false, error: "This email already has a pending invite. Use its verification link to continue." }
  }

  const result = await createPendingUser(parsed.data)

  return {
    ok: true,
    delivered: result.delivered,
    email: parsed.data.email,
    verifyUrl: result.verifyUrl,
    warning: result.error,
  }
}
