import "server-only"

import { envValue } from "./env"

/**
 * Email delivery for account verification.
 *
 * Delivery methods, tried in this order:
 *  1. Resend HTTP API  — most reliable on Cloudflare Workers.
 *     Set: RESEND_API_KEY (and SMTP_FROM as "RETROVAULT <no-reply@yourdomain>").
 *  2. SMTP via nodemailer — works with Gmail app passwords, Outlook, Zoho,
 *     Mailgun, or your own server.
 *     Set: SMTP_HOST, SMTP_PORT (465 = secure, 587 = STARTTLS),
 *          SMTP_USER, SMTP_PASSWORD, SMTP_FROM.
 *  3. Without either, the verification link is logged to the server console
 *     and shown to the requester/admin so the flow still works.
 *
 * Secrets are read from the Cloudflare runtime context first (wrangler secret
 * put) with process.env as the fallback (local dev / self-hosted).
 */

export type MailResult = {
  delivered: boolean
  error?: string
}

function smtpConfigured() {
  return Boolean(envValue("SMTP_HOST") && envValue("SMTP_FROM"))
}

function resendConfigured() {
  return Boolean(envValue("RESEND_API_KEY"))
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function inviteEmailContent(name: string, verifyUrl: string) {
  const safeName = escapeHtml(name)

  return {
    subject: "Finish creating your RETROVAULT account",
    text: [
      `Hi ${name},`,
      "",
      "You have been invited to the RETROVAULT collectibles catalog.",
      "Open the link below and choose a password to finish creating your account:",
      "",
      verifyUrl,
      "",
      "The link expires in 48 hours. If you were not expecting this email you can ignore it.",
    ].join("\n"),
    html: [
      `<p>Hi ${safeName},</p>`,
      "<p>You have been invited to the <strong>RETROVAULT</strong> collectibles catalog.</p>",
      `<p><a href="${verifyUrl}">Finish creating your account</a> — the link opens a page where you choose your own password.</p>`,
      "<p style=\"color:#666\">The link expires in 48 hours. If you were not expecting this email you can ignore it.</p>",
    ].join("\n"),
  }
}

async function sendViaResend(
  to: string,
  content: { subject: string; text: string; html: string },
): Promise<MailResult> {
  const from = envValue("SMTP_FROM") ?? "RETROVAULT"

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${envValue("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject: content.subject,
      html: content.html,
      text: content.text,
    }),
  })

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 150)

    return { delivered: false, error: `Resend ${response.status}: ${detail}` }
  }

  return { delivered: true }
}

async function sendViaSmtp(
  to: string,
  content: { subject: string; text: string; html: string },
): Promise<MailResult> {
  const nodemailer = await import("nodemailer")

  const port = Number(envValue("SMTP_PORT") ?? 587)

  const transport = nodemailer.createTransport({
    host: envValue("SMTP_HOST"),
    port,
    secure: port === 465,
    auth:
      envValue("SMTP_USER") && envValue("SMTP_PASSWORD")
        ? {
            user: envValue("SMTP_USER")!,
            pass: envValue("SMTP_PASSWORD")!,
          }
        : undefined,
  })

  await transport.sendMail({
    from: envValue("SMTP_FROM"),
    to,
    subject: content.subject,
    text: content.text,
    html: content.html,
  })

  return { delivered: true }
}

export async function sendInviteEmail(options: {
  to: string
  name: string
  verifyUrl: string
}): Promise<MailResult> {
  const { to, name, verifyUrl } = options
  const content = inviteEmailContent(name, verifyUrl)

  if (resendConfigured()) {
    const resend = await sendViaResend(to, content)

    if (resend.delivered) {
      return { delivered: true }
    }

    console.error(`[invite] Resend failed for ${to}: ${resend.error}`)

    if (!smtpConfigured()) {
      console.log(`[invite] Verification link for ${to}:\n${verifyUrl}`)

      return { delivered: false, error: resend.error }
    }

    // Fall through to SMTP.
  }

  if (smtpConfigured()) {
    try {
      const smtp = await sendViaSmtp(to, content)

      if (smtp.delivered) {
        return { delivered: true }
      }

      return { delivered: false, error: smtp.error }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error"

      console.error(`[invite] SMTP failed for ${to}: ${message}`)
      console.log(`[invite] Verification link for ${to}:\n${verifyUrl}`)

      return { delivered: false, error: message }
    }
  }

  console.log(
    `[invite] SMTP is not configured. Verification link for ${to}:\n${verifyUrl}`,
  )

  return { delivered: false }
}

export async function sendContactEmail(options: {
  to: string
  name: string
  email: string
  subject: string
  message: string
}): Promise<MailResult> {
  const { to, name, email, subject, message } = options
  const content = {
    subject: `[RetroVault Contact] ${subject}`,
    text: [
      `New contact form submission from RetroVault website:`,
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Subject: ${subject}`,
      "",
      `Message:`,
      `${message}`,
      "",
      "",
      "— RetroVault Contact Form",
    ].join("\n"),
    html: [
      `<p>New contact form submission from RetroVault website:</p>`,
      `<ul>`,
      `<li><strong>Name:</strong> ${escapeHtml(name)}</li>`,
      `<li><strong>Email:</strong> ${escapeHtml(email)}</li>`,
      `<li><strong>Subject:</strong> ${escapeHtml(subject)}</li>`,
      `</ul>`,
      `<p><strong>Message:</strong></p>`,
      `<p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>`,
    ].join("\n"),
  }

  return sendViaResend(to, content)
}
