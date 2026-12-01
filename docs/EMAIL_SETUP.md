# Email verification settings

RetroVault creates accounts only after a person opens an emailed verification
link and picks a password. The same email machinery is used by:

- **Public signup** (`/signup`) - creates a pending invite with the `member` role.
- **Admin invites** (`/users`) - creates a pending invite with any role, and can
  resend or cancel invites.

Delivery is configured with environment settings and supports three modes,
tried in this order by `src/lib/mailer.ts`:

| Priority | Mode        | Required settings                                            | Notes                                            |
| -------- | ----------- | ------------------------------------------------------------ | ------------------------------------------------ |
| 1        | Resend API  | `RESEND_API_KEY`, `SMTP_FROM`                                | Recommended on Cloudflare Workers (HTTP based).  |
| 2        | SMTP        | `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, `SMTP_USER`, `SMTP_PASSWORD` | Gmail app password, Outlook, Zoho, Mailgun, ... |
| 3        | Fallback    | none                                                         | Link is logged on the server and shown in the UI so the flow still works. |

Settings are read from the Cloudflare runtime context first (wrangler vars and
secrets) with `process.env` as the fallback (local dev / self-hosted).

## Where settings live

| File           | Applies to                                    |
| -------------- | --------------------------------------------- |
| `.env.local`   | Plain `next dev` (`npm run dev`)              |
| `.dev.vars`    | `wrangler dev` / `npm run cf:preview`         |
| wrangler.jsonc `vars` | Non-secret values on the deployed worker (`APP_URL`) |
| `wrangler secret put` | Secret values on the deployed worker (API keys, passwords) |

## Settings reference

| Setting            | Purpose                                                                 |
| ------------------ | ----------------------------------------------------------------------- |
| `APP_URL`          | Origin used to build verification links. Must match where the app is actually reachable (`http://localhost:3001` locally, `https://fresh.collections.eyeamfresh.blog` in production - already set in `wrangler.jsonc`). |
| `SMTP_FROM`        | From header, e.g. `RetroVault <no-reply@eyeamfresh.blog>`. With Resend this must be a domain verified in your Resend account (or their test `onboarding@resend.dev`). |
| `RESEND_API_KEY`   | API key from resend.com/api-keys. Set to use Resend (recommended).       |
| `SMTP_HOST`        | SMTP server hostname.                                                    |
| `SMTP_PORT`        | `465` = implicit TLS, `587` = STARTTLS (default).                        |
| `SMTP_USER`        | SMTP username (usually the email address). Optional for unauthenticated relays (e.g. the local catcher). |
| `SMTP_PASSWORD`    | SMTP password. For Gmail this is an **App Password**, not the account password. |

## Production setup (deployed worker)

The worker currently has **no mail secrets configured**, so production falls
back to showing the verification link in the UI. To deliver real email:

### Option A - Resend (recommended; works on Cloudflare Workers)

1. Create an API key at https://resend.com/api-keys and verify your sending
   domain at https://resend.com/domains (or use `onboarding@resend.dev` while
   testing).
2. Store the secrets:

   ```sh
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put SMTP_FROM   # e.g. RetroVault <no-reply@eyeamfresh.blog>
   ```

3. Redeploy (secrets take effect for new deployments) and sign up with a real
   address to confirm delivery.

### Option B - SMTP (Gmail / Outlook / Mailgun / own server)

> nodemailer needs outbound TCP sockets. On Cloudflare Workers this only works
> through Relay-style providers or with worker TCP support enabled; if SMTP
> fails on the worker, use Resend instead. SMTP is the reliable choice when
> self-hosting on Node.

```sh
npx wrangler secret put SMTP_HOST
npx wrangler secret put SMTP_PORT     # 465 or 587
npx wrangler secret put SMTP_USER
npx wrangler secret put SMTP_PASSWORD
npx wrangler secret put SMTP_FROM
```

### Verify a secret is set

```sh
npx wrangler secret list
```

(Secret values cannot be read back after being stored.)

## Local development

1. Start the SMTP catcher in one terminal:

   ```sh
   npm run dev:smtp
   ```

   It accepts every message on port 2525 and prints the full email, including
   the verification link.

2. Start the app in another terminal:

   ```sh
   npm run dev -- --port 3001
   ```

   `.env.local` already points `APP_URL` at `http://localhost:3001`, `SMTP_HOST`
   at `127.0.0.1` and `SMTP_PORT` at `2525`.

3. Sign up at `http://localhost:3001/signup` (or invite someone from
   `/users`). The catcher prints the message; open the `verify?token=...` link
   and choose a password to complete the account.

To send real email locally instead, fill in `SMTP_USER` / `SMTP_PASSWORD`
(`.env.local`) or `RESEND_API_KEY` and restart the app.

## How the fallback behaves

Without any mail settings the flow is fully functional but not delivered: the
verification link is logged by the server (`[invite] ...`) and returned to the
signup/invite UI, which displays it. This keeps signups possible before email
is configured - remove it from the UI if the app should be invite-only and
mail must be configured first.
