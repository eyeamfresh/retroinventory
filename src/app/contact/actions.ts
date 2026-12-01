"use server"

import { envValue } from "@/lib/env"
import { sendContactEmail } from "@/lib/mailer"

export type ContactState = {
  ok?: boolean
  error?: string
}

export async function submitContactForm(
  _previousState: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const name = String(formData.get("name") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim()
  const subject = String(formData.get("subject") ?? "").trim()
  const message = String(formData.get("message") ?? "").trim()

  if (name.length < 2) {
    return { ok: false, error: "Name must be at least 2 characters." }
  }

  if (!email || !subject || message.length < 10) {
    return { ok: false, error: "Complete the subject and enter at least 10 characters for your message." }
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." }
  }

  const to = envValue("SMTP_FROM") ?? "onboarding@resend.dev"
  const result = await sendContactEmail({ to, name, email, subject, message })

  if (!result.delivered) {
    return {
      ok: false,
      error: result.error ?? "The message could not be sent. Please try again later.",
    }
  }

  return { ok: true }
}
