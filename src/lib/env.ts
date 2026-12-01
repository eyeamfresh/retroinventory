import "server-only"

import { getCloudflareContext } from "@opennextjs/cloudflare"

/**
 * Read a server-side setting by key. Secrets and vars set with
 * `wrangler secret put` / `wrangler.jsonc` `vars` live in the Cloudflare
 * runtime context; settings from `.env.local` (plain `next dev`) or the
 * real process environment land in `process.env`. Both are checked here so
 * the same code path works locally, in preview, and on the deployed worker.
 */
export function envValue(key: string): string | undefined {
  try {
    const context = getCloudflareContext()
    const bag = context?.env as Record<string, unknown> | undefined

    const fromContext = bag?.[key]

    if (typeof fromContext === "string" && fromContext) {
      return fromContext
    }
  } catch {
    // Not running on Cloudflare.
  }

  return process.env[key] || undefined
}
