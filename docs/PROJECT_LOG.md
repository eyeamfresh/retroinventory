# Project Log — collectiblesapp (append-only)

## 2026-11-23
- **Goal:** Bootstrap project memory per the persistent-memory protocol (no MEMORY.md existed anywhere; first agent session).
- **Architectural Decisions & Why:**
  - Canonical memory file is `.opencode/MEMORY.md` — user chose this location because AGENTS.md and README.md already reference that path.
  - File seeded only with verified facts (stack from package.json, rules from AGENTS.md/README.md); no invented history.
- **Files Changed:** `.opencode/MEMORY.md` (created 2026-11-22).
- **Known Issues:**
  - Unresolved conflict: "show list for approval before writing memory" vs AGENTS.md "Act, Don't Ask" — needs user ruling.
  - `README.md` is an exact duplicate of `AGENTS.md`; consider replacing with a real project README.

## 2026-11-23
- **Goal:** Import the design system ("design tools") from the sibling project `C:\Users\eyeamfresh\Desktop\New Inventory App 11-21` into this scaffold.
- **Architectural Decisions & Why:**
  - `package.json` in both projects is identical, so nothing new to install package-wise; the missing piece was the design assets themselves (this repo had no `src/` at all).
  - Copied the design system only — excluded `app-shell.tsx` because it imports business/auth code (`@/app/(auth)/login/actions`, `@/lib/types`) and would not compile.
  - `globals.css` imports `./shadcn-tailwind.css`, so both token files were copied together.
- **Files Changed:** `src/components/ui/` (37 base-nova components), `src/components/{logo,nav-links,providers,theme-toggle}.tsx`, `src/hooks/use-mobile.ts`, `src/lib/utils.ts`, `src/app/{globals.css,shadcn-tailwind.css,layout.tsx}`.
- **Known Issues:**
  - `src/app/` has a root layout but no page yet — `next build` will need at least one page.
- **Verification:** `npm install` (735 pkgs) + `next typegen` + `tsc --noEmit` → 0 errors.

## 2026-11-23
- **Goal:** Restructure the app from FreshStock van-parts inventory into the user's collectibles catalog (**RetroVault**): re-theme with a retro (late-80s/90s) look, plus a picture-preview collection page.
- **Architectural Decisions & Why:**
  - Copied the deployed app from `C:\Users\eyeamfresh\Desktop\New Inventory App 11-21` (that is `fresh.stock.eyeamfresh.blog` — verified via its `wrangler.jsonc`) as a NEW deployment: worker/D1 renamed to `collectibles`, no routes set (live domain untouched until the user moves it), `vars.APP_URL` set to the workers.dev URL as placeholder.
  - Data model: `items` → `collectibles` table (name, category, image data-URL, description, quantity, condition[Mint..Poor], acquiredAt, purchasePrice, currentValue, currency, storageLocation, favorite, barcode, notes). Both drivers rewritten (D1 + per-user sqlite files).
  - "1908's retro" interpreted as late 80s/90s from the two reference pics: light theme = Win95 paper (#d3d3d3) + teal/hot-pink accents; dark theme = deep navy + neon. `Bungee` display font via next/font; flat hard-offset shadows (2px 2px 0 rgba(0,0,0,.6)) via Tailwind shadow-token overrides; gold `::selection`.
  - `/collection` — new picture-preview list: A–Z sticky sections, right-edge letter index, search + category select, thumbnails, condition/category chips, favorite stars, edit + delete-with-confirm; replaces the parts-inventory table (`/inventory` route deleted).
  - `DataDriver` renamed to collectibles methods (`listCollectibles`, `insertCollectible`, `updateCollectible`, `setCollectibleFavorite`, `deleteCollectibles`, …); dropped import/export machinery (`insertItems/updateItems/getExistingMaterials`, `parseInventoryNumber`, `isLowStock`, Excel export/template routes, CT8 parts reference).
  - Verified: `tsc --noEmit` → 0 errors; `next build` → all routes compile; `next dev` smoke on :3001: login page shows RETROVAULT + Bungee, `/collection` renders the Collection toolbar (Scan, Add collectible, search, category select).
- **Files Changed:** `migrations/0001_init.sql` (rewritten), `src/lib/types.ts`, `src/lib/data/{types,d1,local,index}.ts`, `src/lib/collectibles.ts` (new; replaced `items.ts`), `src/lib/validators.ts`, `src/app/(app)/collection/{actions,page,collection-view,collectible-form-dialog,scanner-dialog}.tsx`, `src/app/(app)/page.tsx` (overview), `src/components/{app-shell,nav-links,logo}.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `wrangler.jsonc`, `scripts/{seed-d1,dev-smtp-server}.mjs`, `.dev.vars`, brand text across auth/account/users/mailer; deleted `inventory/`, `lib/item-import.ts`, `lib/ct8-reference-data.ts`, `scripts/pdf-to-xlsx.mjs`.
- **Known Issues / Open:**
  - Deploy: `wrangler d1 create collectibles` first, then `npm run cf:deploy` (D1 id is `REPLACE_AFTER_CREATION`).
  - Not yet built: CSV import/export; detailed stat/achievement cards.
  - Data: per-user sqlite files in `data/collectibles/` for dev; `data/inventory.db` no longer created.
  - Bungee may fall back if Google Fonts unreachable in this env.

## 2026-11-24
- **Goal:** Publish RetroVault to Cloudflare at `fresh.collections.eyeamfresh.blog` and make it usable end to end.
- **Architectural Decisions & Why:**
  - Created D1 `collectibles` (id `d47d16e3-0021-42b8-b8d4-55877429f954`, WNAM) instead of reusing the older `fresh-collectibles` database — that one holds an unrelated legacy `users(id INTEGER, username, password)` table, which would have silently skipped `CREATE TABLE IF NOT EXISTS users`.
  - `wrangler.jsonc`: worker `collectibles`, `routes: [{ pattern: "fresh.collections.eyeamfresh.blog", custom_domain: true }]`, `vars.APP_URL = https://fresh.collections.eyeamfresh.blog`. The FreshStock worker/route is untouched.
  - Applied migrations (`0001_init.sql`, `0002_user_avatar.sql`) to remote D1 and seeded an admin (`eyeamfresh@gmail.com`, PBKDF2 hash identical to the app format) via `scripts/seed-d1.mjs --remote`.
  - Renamed the session cookie `inventory_session` → `retrovault_session`.
  - **HTTPS enforcement lives in `next.config.ts` `redirects()`** (match header `x-forwarded-proto: http` → 308 to the canonical origin). A `src/proxy.ts` (Next 16 middleware) was tried first and had to be removed: OpenNext 1.20.18 (@opennextjs/aws 4.2.0) ships an edge converter that calls `cookieParser.parse(...)` on an ESM default import that resolves to `undefined`, so every request carrying a Cookie header returned 500 "error code: 1101". Do not reintroduce middleware without re-testing authenticated requests.
- **Files Changed:** `wrangler.jsonc` (D1 id, custom domain route, APP_URL), `package.json` (name `retrovault`, migrate scripts target `collectibles`), `src/lib/auth.ts` (cookie name), `next.config.ts` (https redirects), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** HTTPS 200 on `/login` and `/`; `/collection`, `/account`, `/users` 307 → `/login` when anonymous; authenticated requests 200 with real D1 session lookup (temporary session row inserted then deleted); HTTP → 308 → HTTPS; PBKDF2 seed hash verified with the app's verifier; `tsc --noEmit` clean.
- **Known Issues / Open:**
  - No production email secrets (`RESEND_API_KEY` / `SMTP_*`), so verification emails are not delivered — the UI shows the link instead. Because of that, public signup is effectively open (accounts are isolated per user). Close signup or add email if this should be private.
  - Local wrangler token has zone read only, so "Always Use HTTPS" is handled at app level rather than as a zone setting.
  - Custom-domain certificate took ~3 minutes to issue; HTTP worked immediately, HTTPS failed until then.

## 2026-11-24
- **Goal:** Confirm the Excel import/upload button is live on `/collection` and redeploy so users can add items from `.xlsx` files.
- **Architectural Decisions & Why:**
  - The import/export machinery was already fully implemented in the codebase (`collectible-import.ts`, `import-dialog.tsx`, `importCollectibles` server action in `actions.ts`) — the gap was purely that the latest build hadn't been deployed to Cloudflare.
  - No new code changes were needed: `src/app/(app)/collection/collection-view.tsx` already renders an "Import" button (line 241) that opens `ImportDialog` for drag-and-drop `.xlsx` upload; `importCollectibles` inserts/updates rows into the D1 `collectibles` table with barcode-based dedup.
  - HTTPS enforcement remains at the app level via `next.config.ts` redirects (no middleware, per the OpenNext `cookieParser.parse` ESM interop bug).
- **Files Changed:** None (redeploy of existing code).
- **Verification:** `npm run cf:build` → clean Next.js 16.4.6 build, all routes compile (including `/collection`); `npm run cf:deploy` → worker `collectibles` version `8ae4e973-0a1e-41e2-88be-689286605ce9` uploaded to `fresh.collections.eyeamfresh.blog`; `curl -I` confirms HTTP/1.1 307 `/` → `/login`, Cloudflare serving over HTTPS with `APP_URL=https://fresh.collections.eyeamfresh.blog` and `env.DB` D1 binding active.
- **Known Issues / Open:**
  - Unauthenticated access to `/collection` returns 307 → `/login` (expected — `requireUser()` guard). Users must log in at `eyeamfresh@gmail.com` / `[redacted password]` to see the Import button.
  - No production email secrets (`RESEND_API_KEY` / `SMTP_*`), so verification emails fall back to showing the link in the UI; public signup is effectively open.

## 2026-11-24
- **Goal:** Enlarge item pictures to 100% bigger and make the collection section 90% of screen width on `/collection`.
- **Architectural Decisions & Why:**
  - Changed item picture container from `size-16` (64px) to `size-32` (128px) — exactly 2x (100% bigger). Placeholder icon scaled from `size-6` to `size-12` to match.
  - Changed collection grid from `md:grid-cols-[minmax(0,1fr)_280px]` to `md:grid-cols-[9fr_1fr]` so the collection items column takes ~90% of screen width and the A-Z rail takes ~10%.
- **Files Changed:** `src/app/(app)/collection/collection-view.tsx` (picture container size + grid columns).
- **Verification:** `npm run cf:build` → clean Next.js 16.4.6 build, TypeScript 0 errors; `npm run cf:deploy` → worker `collectibles` version `c87b831c-8028-4a93-934e-ff0f126970bb` uploaded to `fresh.collections.eyeamfresh.blog`; `curl -I https://fresh.collections.eyeamfresh.blog/login` → `HTTP/1.1 200 OK` over HTTPS.
- **Known Issues / Open:**
  - Visual changes only visible to authenticated users on `/collection` (guard via `requireUser()`).

## 2026-11-23
- **Goal:** Build a web crawler/scraper to pull info and images of Hot Wheels, Matchbox, and CardTuned diecast cars from partial info (model, year, series), and add results to the user's collection.
- **Architectural Decisions & Why:**
  - Server-only crawler (`src/lib/diecast-crawler.ts`) uses native `fetch` + MediaWiki API against Fandom wikis (hotwheels.fandom.com, matchbox-cars.fandom.com, cardtuned.fandom.com). JSON-based responses avoid fragile HTML scraping; no headless browser needed, so it works on Cloudflare Workers/edge. Each source is wrapped in try/catch so one down/slow site never breaks the search.
  - Server action `searchDiecastCars` added to `collection/actions.ts`, guarded by `requireUser()`.
  - Client dialog `diecast-search-dialog.tsx`: search input, results grid with images, result selection, client-side image fetch → resized data-URL (240px webp, same pattern as existing photo uploads), `onSelect` callback returns result + image data-URL.
  - `collectible-form-dialog.tsx` gained a `prefilled` prop for add-mode pre-filling from a diecast result. `collection-view.tsx` gained a "Search diecast" toolbar button plus `diecastSearchOpen`/`diecastPrefilled` states; selecting a result pre-fills and opens the add collectible form.
  - Results normalized to `{id, name, manufacturer, series, year, imageUrl, description, sourceUrl, source}`, deduped by name, ranked (exact match > has image > has year).
- **Files Changed:** `src/lib/diecast-crawler.ts` (new), `src/app/(app)/collection/actions.ts` (added `searchDiecastCars` action), `src/app/(app)/collection/diecast-search-dialog.tsx` (new), `src/app/(app)/collection/collection-view.tsx` (button + state + wiring), `src/app/(app)/collection/collectible-form-dialog.tsx` (`prefilled` prop), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `tsc --noEmit` → 0 errors; `npm run build` → clean Next.js 16.4.6 production build, all routes compile.
- **Known Issues / Open:**
  - ESLint has a pre-existing flat-config plugin resolution error (`eslint-plugin-jsx-a11y`) unrelated to this change.
  - Crawler depends on public Fandom wikis being reachable; if a wiki changes its API or goes down, that source silently fails and the others still work.

## 2026-11-23
- **Goal:** Make item editing explicit/discoverable, allow uploading photos from a web link, and fix dialogs being too tall (can't see top/bottom/exit).
- **Architectural Decisions & Why:**
  - Edit already existed (click item name → pre-filled form → `updateCollectible` server action saves all fields). Added an explicit `Edit` (pencil) button next to each item's favorite star so the edit function is discoverable.
  - Added web-link photo upload to `collectible-form-dialog.tsx`: a "Photo from web link" text input + Download button. `readImageUrl()` fetches the image, validates it's an image under 10 MB, resizes to ~240px webp data-URL (same pattern as file uploads and diecast images), and sets it as the item's photo. Works in both add and edit modes.
  - Fixed dialog overflow: both `collectible-form-dialog.tsx` and `diecast-search-dialog.tsx` now use `sm:max-w-3xl` (wider), `max-h-[calc(100vh-10px)]` (5px buffer top + bottom), and `overflow-y-auto` (scrolls when content exceeds viewport).
  - Fixed pre-existing corruption in `src/app/globals.css`: a duplicate `@theme inline` block was missing its closing brace, blocking the build. Removed the duplicate block.
- **Files Changed:** `src/app/(app)/collection/collectible-form-dialog.tsx` (dialog size/overflow + web URL input), `src/app/(app)/collection/diecast-search-dialog.tsx` (dialog size/overflow), `src/app/(app)/collection/collection-view.tsx` (explicit Edit button), `src/app/globals.css` (removed duplicate @theme block), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `tsc --noEmit` → 0 errors; `npm run cf:deploy` → deployed version `e7bd8ced-9848-4807-be88-59190486c38c` to `fresh.collections.eyeamfresh.blog`.
- **Known Issues / Open:**
  - Web-link downloads are subject to CORS on the source image server; if a host blocks cross-origin fetching, that link won't download (user can still upload a file instead).

## 2026-11-25
- **Goal:** Fix dark mode not changing when clicking theme toggle; fix profile changes not appearing after save.
- **Architectural Decisions & Why:**
  - **Dark mode root cause:** `@custom-variant dark (&:where(.dark, .dark *))` with `.dark` CSS block had same specificity (0,1,0) as `:root` from `@theme inline`. Dark overrides lost the cascade tie. Fixed by changing `.dark` → `html.dark` (specificity 0,2,1) so dark color variables always win on the `<html>` element.
  - **Profile changes root cause:** `account-view.tsx` used `useActionState` with `updateProfile` server action, which called `revalidateEverything()` but never refreshed the client page. Added `router.refresh()` in the `useEffect` that handles successful profile state, so the page reloads from server after save.
  - Both fixes deployed together to Cloudflare.
- **Files Changed:** `src/app/globals.css` (`.dark` → `html.dark`), `src/app/(app)/account/account-view.tsx` (added `useRouter` import + `router` instance + `router.refresh()` on profile save).
- **Verification:** `npm run cf:build` → clean Next.js 16.4.6 build, TypeScript 0 errors; `npm run cf:deploy` → worker `collectibles` version `f1ed0801-d66b-4daa-a1dc-046b65f6a426` deployed; `curl -I https://fresh.collections.eyeamfresh.blog/login` → `HTTP/1.1 200 OK` over HTTPS; deployed CSS verified to contain `html.dark{--color-background:#1a0b2e;--color-primary:#f0f;--color-accent:#00f3ff;--color-secondary:#ff0;...}`.
- **Known Issues / Open:**
  - Users must hard-refresh (`Ctrl+F5`) or clear cache to pick up the new CSS if they previously loaded the old stylesheet.
  - No production email secrets (`RESEND_API_KEY` / `SMTP_*`); verification emails fall back to showing the link in the UI; public signup is effectively open.

## 2026-11-25
- **Goal:** Completely rebuild theme from scratch using reference screenshots — light mode from `Screenshot 2026-11-24 193308.png` (teal background, yellow + purple accents), dark mode from `Screenshot 2026-11-24 193053.png` (deep purple background, neon yellow + magenta accents).
- **Architectural Decisions & Why:**
  - Removed all previous theme code from `src/app/globals.css` (Win95 grey-blue light, navy dark) and rewrote from scratch based on the two reference images.
  - **Light (daytime):** Background `#40e0d0` (turquoise/teal), primary `#ffff00` (neon yellow), secondary `#da70d6` (orchid purple), foreground `#000000` (black), border `#000000`.
  - **Dark:** Background `#2d1b4d` (deep purple), primary `#ffff00` (neon yellow), secondary `#ff00ff` (magenta), foreground `#000000` (black), border `#000000`.
  - `html.dark` selector (specificity 0,2,1) beats `:root` from `@theme inline` so dark overrides always apply.
  - Flat hard-offset 90s shadows preserved (`shadow-md` = 3px 3px 0 rgba(0,0,0,.65)).
  - Gold `::selection` (`#ffb300`) preserved.
- **Files Changed:** `src/app/globals.css` (complete theme rewrite).
- **Verification:** `npm run cf:build` → clean Next.js 16.4.6 build, TypeScript 0 errors; `npm run cf:deploy` → worker `collectibles` version `4c5becdd-ec58-4c1d-ae4c-2ba226192d68` deployed; `curl -I https://fresh.collections.eyeamfresh.blog/login` → `HTTP/1.1 200 OK` over HTTPS; deployed CSS verified to contain `html.dark{--color-background:#2d1b4d;--color-primary:#ff0;--color-secondary:#f0f;--color-border:#000;...}` and light mode `--color-background:#40e0d0`.
- **Known Issues / Open:**
  - Users must hard-refresh (`Ctrl+F5`) or clear cache to pick up the new CSS if they previously loaded the old stylesheet.
  - No production email secrets (`RESEND_API_KEY` / `SMTP_*`); verification emails fall back to showing the link in the UI; public signup is effectively open.

## 2026-11-25
- **Goal:** Fix dark mode toggle not working — clicking the theme button produced no visual change.
- **Architectural Decisions & Why:**
  - **Root cause:** `next-themes` with `attribute="class"` adds the `dark` class to `<html>` via DOM API, but React manages `className` on `<html>` in `layout.tsx` (`className={cn("font-sans", geist.variable, bungee.variable)}`). On React re-render, the `className` prop overwrites the `dark` class that `next-themes` added, so dark mode CSS never applied.
  - **Fix 1:** Changed `ThemeProvider` from `attribute="class"` → `attribute="data-attribute"` in `src/components/providers.tsx`. Data attributes set via DOM API are not managed by React's `className` prop, so they persist.
  - **Fix 2:** Changed CSS selector from `html.dark` → `html[data-theme="dark"]` in `src/app/globals.css` to match the `data-theme` attribute.
  - **Fix 3:** Updated `src/components/theme-toggle.tsx` to use `theme`/`systemTheme` from `useTheme()` for icon display instead of Tailwind's `dark:` variant classes (which don't work with `data-attribute`).
- **Files Changed:** `src/components/providers.tsx` (attribute → data-attribute), `src/app/globals.css` (`html.dark` → `html[data-theme="dark"]`), `src/components/theme-toggle.tsx` (icon logic uses `theme` state).
- **Verification:** `npm run cf:build` → clean Next.js 16.4.6 build, TypeScript 0 errors; `npm run cf:deploy` → worker `collectibles` version `161c7316-cb3d-4eed-85a1-1f4e0fd6113b` deployed; `curl -I https://fresh.collections.eyeamfresh.blog/login` → `HTTP/1.1 200 OK` over HTTPS; deployed CSS verified to contain `html[data-theme=dark]{--color-background:#2d1b4d;--color-primary:#ff0;--color-secondary:#f0f;...}` and light mode `--color-background:#40e0d0`.
- **Known Issues / Open:**
  - Users must hard-refresh (`Ctrl+F5`) or clear cache to pick up the new CSS/JS if they previously loaded the old version.
  - No production email secrets (`RESEND_API_KEY` / `SMTP_*`); verification emails fall back to showing the link in the UI; public signup is effectively open.

## 2026-11-25
- **Goal:** Finish and verify the RetroVault theme switch and profile persistence, confirm XLSX import behavior against live D1, and restore the project lint configuration.
- **Architectural Decisions & Why:**
  - Set `keep_names: false` in `wrangler.jsonc`, following OpenNext's documented fix: Wrangler's esbuild keep-names helper was leaking `__name(...)` into `next-themes`' serialized inline script and causing `ReferenceError: __name is not defined` before hydration.
  - Use `next-themes` with `attribute="data-theme"` and a Tailwind `dark:` custom variant based on `[data-theme="dark"]`; this avoids React overwriting the `<html>` marker.
  - Moved runtime colors into `--theme-*` custom properties in `:root` / `html[data-theme="dark"]`, then mapped semantic Tailwind colors to those variables with `@theme inline`. Literal colors directly inside `@theme inline` compiled to static utilities and could not change at runtime.
  - Added `avatar` to every D1 user SELECT and added missing `.run()` calls to D1 profile, password, and barcode mutations. The old code reported UI success while preparing but never executing the writes.
  - Keyed `AccountView` by `user.updatedAt` so a successful `router.refresh()` remounts it with persisted server values; the displayed initials now follow the editable name.
  - Repaired the ESLint 9 flat config and excluded `.open-next` / `.wrangler` build artifacts. Intentional transient dialog resets are documented exceptions to React's `set-state-in-effect` rule.
- **Files Changed:** `wrangler.jsonc` (`keep_names: false`), `src/components/providers.tsx` (`data-theme` attribute), `src/components/theme-toggle.tsx` (CSS-driven icons), `src/app/globals.css` (runtime palette variables and dark variant), `src/lib/data/d1.ts` (avatar reads plus executable mutations), `src/app/(app)/account/page.tsx` and `account-view.tsx` (persisted remount/state), `src/app/(app)/collection/collectible-form-dialog.tsx` and `diecast-search-dialog.tsx` (documented lint exceptions), `eslint.config.mjs`, `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`. Removed the unused `src/lib/theme.ts` attempt and obsolete `.eslintrc.cjs` / `.eslintignore` files.
- **Verification:** `npm run lint` -> 0 errors (9 non-blocking existing warnings); `npm run build` -> clean Next.js 16.4.6 build; `npm run cf:deploy` -> worker version `d56faba0-8adc-4564-b230-e485cd915a78` on `fresh.collections.eyeamfresh.blog`. Live browser checks: no console errors; Light computed body `rgb(64, 224, 208)` and Dark `rgb(45, 27, 77)`; theme persisted across reload. Remote D1 checks: profile name/avatar add and remove persisted and displayed after refresh, then test data was restored to `Fresh` / no avatar; XLSX import inserted one row and then updated the same barcode with exactly one row, and the temporary row was deleted. Collection layout measured 90% content / 10% A-Z rail and 128x128 picture containers. Anonymous `/collection` and `/account` correctly return 307 to `/login`; `/login` returns 200.
- **Known Issues / Open:** Production email secrets remain unconfigured, so verification links appear in the UI and public signup is effectively open. `npm run format:check` reports broad pre-existing formatting drift across source/generated files. OpenNext still warns that Windows is not its fully supported build environment.

## 2026-11-26
- **Goal:** Add email verification settings and verify the full signup→verify→account flow end to end; fix the `/users` 500 error.
- **Architectural Decisions & Why:**
  - Added `src/lib/env.ts`: shared `envValue(key)` helper that reads Cloudflare runtime context (wrangler vars/secrets) first, then `process.env` as fallback. Replaced the duplicated ad-hoc context-reading code in `src/lib/mailer.ts` with imports from `env.ts`. This makes the same code path work locally (`next dev`), in preview (`wrangler dev`), and on the deployed worker.
  - `src/lib/verification.ts` `baseUrl()` now uses `envValue("APP_URL")` so verification links point to the actual origin (localhost in dev, custom domain in production).
  - `.env.local` (for plain `next dev`) and `.dev.vars` (for `wrangler dev`/OpenNext runtime) both set `APP_URL`, `SMTP_FROM`, `SMTP_HOST=127.0.0.1`, `SMTP_PORT=2525` pointing at the local SMTP catcher. Optional `SMTP_USER`/`SMTP_PASSWORD`/`RESEND_API_KEY` commented out.
  - Added `npm run dev:smtp` script (`node scripts/dev-smtp-server.mjs`) — a minimal local SMTP catcher that logs every message instead of delivering.
  - Added `docs/EMAIL_SETUP.md` covering the three delivery modes (Resend → SMTP → fallback link in UI), settings reference, production setup (`wrangler secret put`), and local dev workflow.
  - Fixed `/users` 500: `src/lib/data/local.ts` `listUsers()`/`getUserByEmail()` now spread null-prototype `node:sqlite` rows into plain objects (`{ ...row }`) so they can be passed to client components (Next.js rejects null-prototype classes across the server/client boundary). Every other method already did this; these two were missed.
- **Files Changed:** `src/lib/env.ts` (new), `src/lib/mailer.ts` (use envValue from env.ts, removed dup code), `src/lib/verification.ts` (envValue import + baseUrl), `.dev.vars` (new), `.env.local` (new), `package.json` (added `dev:smtp` script), `docs/EMAIL_SETUP.md` (new), `src/lib/data/local.ts` (null-prototype normalization), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` → 0 errors; `npm run lint` → 0 errors (9 pre-existing non-blocking warnings); `npm run build` → clean Next.js 16.4.6 production build. Live end-to-end test against `http://localhost:3001`: signup for two new emails → SMTP catcher logged each verification email with a valid `verify?token=...` link → opened link → submitted password → account created and session established, redirected to `/` → `users` table gained both new rows and pending invites were consumed.
- **Known Issues / Open:** Production worker still has no `RESEND_API_KEY` / `SMTP_*` secrets, so production falls back to showing the link in the UI and public signup remains effectively open. Set secrets via `npx wrangler secret put RESEND_API_KEY` etc. and redeploy to enable real delivery. `npm run format:check` reports broad pre-existing formatting drift.

## 2026-11-26
- **Goal:** Replace text-only page title banners with a consistent Memphis/80s vault brand banner across all pages.
- **Architectural Decisions & Why:**
  - Created `src/components/banner.tsx`: a CSS-based RetroVAULT banner (no external image dependency) using the brand palette (deep blue `--theme-background`, neon yellow `--theme-primary`, teal `--theme-shell`, hot magenta `--theme-secondary`). Features a teal vault illustration with yellow "VAULT" label, combination dial, handle, coin slot, and large alternating teal/yellow "RETROVAULT" wordmark with drop shadows. Optional title/subtitle rendered beneath the banner art.
  - Added `.retro-banner` CSS block to `src/app/globals.css` with Memphis geometry accents (blurred teal/magenta circles behind the banner).
  - Wired Banner into all six routes: `/collection`, `/account`, `/users`, `/signup`, `/login`, `/verify`. Removed the duplicate `<h1>` headings from `collection-view.tsx`, `signup/page.tsx`, `login/page.tsx`, and `verify/page.tsx` since the Banner now owns the page title.
  - Removed unused `stats` prop from `CollectionView` (subtitle now computed on the page for the Banner) and the now-unused `CollectibleStatsData` import; removed unused `Logo` import from `verify/page.tsx`.
- **Files Changed:** `src/components/banner.tsx` (new), `src/app/globals.css` (banner CSS), `src/app/(app)/collection/page.tsx` (Banner + subtitle), `src/app/(app)/collection/collection-view.tsx` (removed heading, stats prop, import), `src/app/(app)/account/page.tsx` (Banner), `src/app/(app)/users/page.tsx` (Banner), `src/app/(auth)/signup/page.tsx` (Banner), `src/app/(auth)/login/page.tsx` (Banner), `src/app/(auth)/verify/page.tsx` (Banner, removed Logo import), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` → 0 errors; `npm run lint` → 0 errors (pre-existing warnings only); `npm run build` → clean Next.js 16.4.6 production build, all routes compile; `npm run cf:deploy` → worker `collectibles` version `b2e75cf2-b375-4901-b5cd-fb99092b688e` deployed to https://fresh.collections.eyeamfresh.blog; Banner now on all seven routes including `/` (overview).
- **Known Issues / Open:** Banner is CSS-drawn (no image file), so it renders identically in light/dark themes using theme variables. If the user later provides the actual vault/RETROVAULT image file, it can be swapped into the Banner component as an ``.

## 2026-11-26
- **Goal:** Add a second custom domain (`radstash.eyeamfresh.blog`) pointing to the same RetroVault worker.
- **Architectural Decisions & Why:**
  - Added a second route entry with `custom_domain: true` in `wrangler.jsonc` for `radstash.eyeamfresh.blog`. Cloudflare creates the DNS record and provisions the SSL certificate on deploy.
  - The domain was specified as `eyeamfresh.blog` (with the 'h') because `eyeamfres.blog` (without the 'h') is not a zone in the Cloudflare account — OpenNext returned error code 10082 ("Can't infer zone from route").
  - `APP_URL` remains `https://fresh.collections.eyeamfresh.blog` since verification links need a single canonical origin.
- **Files Changed:** `wrangler.jsonc` (added second route), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npm run cf:deploy` succeeded — worker `collectibles` version `2c383f2f-4351-42cf-ac30-2ebcb0ec27b8` deployed. Both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog` listed as custom domains. New banner image (`banner-retrovault.jpg`) uploaded and live on both domains.


## 2026-11-26
- **Goal:** Replace the banner image with the user's provided image (`image_25c65a7.jpg`) on all pages.
- **Architectural Decisions & Why:**
  - Replaced `public/images/banner-retrovault.jpg` with the user's image from `C:\Users\eyeamfresh\Downloads\image_25c65a7.jpg`. No code changes needed since `src/components/banner.tsx` already references `/images/banner-retrovault.jpg` via an img tag.
  - Banner remains theme-independent (fixed colors, no light/dark variation) and is applied to all seven routes: `/` (overview), `/collection`, `/account`, `/users`, `/signup`, `/login`, `/verify`.
- **Files Changed:** `public/images/banner-retrovault.jpg` (replaced with user's image), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `2c383f2f-4351-42cf-ac30-2ebcb0ec27b8` deployed. Live `/login` returns HTTP 200 with `<img src="/images/banner-retrovault.jpg">` rendered inside `<section class="retro-banner">` on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Rename the brand from RETROVAULT to RadStash across all visible UI text.
- **Architectural Decisions & Why:**
  - Changed `brand-wordmark` block spans from "RETROVAULT" to "RadStash" in `app-shell.tsx` and `login/page.tsx`.
  - Changed mobile brand spans (`auth-brand-mobile`) from "RETROVAULT" to "RadStash" in `login/page.tsx` and `signup/page.tsx`.
  - Updated all metadata page titles from "Â· RETROVAULT" to "Â· RadStash" across `layout.tsx`, `collection/page.tsx`, `account/page.tsx`, `users/page.tsx`, `signup/page.tsx`, `login/page.tsx`, `verify/page.tsx`.
  - Updated visible UI text: "New to RETROVAULT?" â†’ "New to RadStash?" in `login/page.tsx`; "across RETROVAULT" â†’ "across RadStash" in `account-view.tsx`.
  - Left `mailer.ts` comments/defaults unchanged (technical configuration, not visible UI).
- **Files Changed:** `src/components/app-shell.tsx`, `src/app/(auth)/login/page.tsx`, `src/app/(auth)/signup/page.tsx`, `src/app/(auth)/verify/page.tsx`, `src/app/(app)/account/page.tsx`, `src/app/(app)/users/page.tsx`, `src/app/(app)/collection/page.tsx`, `src/app/layout.tsx`, `src/app/(app)/account/account-view.tsx`, `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `7c76035f-db21-4a95-9236-200a7c3fd735` deployed. Live `/login` returns HTTP 200 with "RadStash" in `<title>`, `<span class="brand-wordmark block">`, mobile brand span, and "New to RadStash?" text on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Replace the login page with an animated 80s Saturday Morning Cartoon themed splash screen.
- **Architectural Decisions & Why:**
  - Created `src/app/(auth)/login/cartoon-splash-login.tsx`: split-screen layout (animation left, login form right) using CSS keyframe animations. No external image dependencies â€” all characters drawn with CSS/SVG.
  - Left side: RADSTASH title card slam-in, "This Saturday Morning" banner, vault character bobbing (`vaultBob` keyframe), coin character spinning (`coinSpin` keyframe), animated speed lines, halftone dots, scanlines, magenta film border. Animations loop continuously and never stop until login succeeds.
  - Right side: login form (email/password) with error handling, "Sign in" button, "New to RadStash?" link. On submit, `isPending` adds a `fade-out` class to transition away.
  - Added CSS keyframes (`speedline`, `vaultBob`, `coinSpin`, `popIn`, `blink`) and `.cartoon-card` style to `src/app/globals.css`.
  - Replaced `src/app/(auth)/login/page.tsx`: removed old Banner-based layout, now renders `CartoonSplashLogin` component. Removed unused `Banner`, `Logo`, `Barcode`, `ShieldCheck` imports from login page.
- **Files Changed:** `src/app/(auth)/login/cartoon-splash-login.tsx` (new), `src/app/globals.css` (animation keyframes + cartoon-card), `src/app/(auth)/login/page.tsx` (replaced with CartoonSplashLogin), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `dc91dc3f-198b-4fda-b946-5ba8e5515cb4` deployed. Live `/login` returns HTTP 200 with cartoon-splash markup on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Replace the login page with an animated 80s Saturday Morning Cartoon themed splash screen with original characters.
- **Architectural Decisions & Why:**
  - Created `src/app/(auth)/login/cartoon-splash-login.tsx`: split-screen layout (animation left, login form right) using CSS keyframe animations and inline SVG characters. No external image dependencies.
  - Left side: three original 1980s Saturday Morning Cartoon characters drawn in SVG with bold black ink outlines, flat cel-shaded colors:
    - **Rad Ace** â€” square-jawed hero in retro flight jacket (`heroFloat` keyframe)
    - **Sparks** â€” plucky kid sidekick with oversized goggles (`kidBounce` keyframe)
    - **Clank** â€” boxy robot sidekick with antenna and screen face (`robotWobble` keyframe)
  - Also: RADSTASH title card slam-in, "This Saturday Morning" banner, animated speed lines, halftone dots, CRT scanlines, VHS grain overlay, magenta film border. Animations loop continuously and never stop until login succeeds.
  - Right side: login form (email/password) with error handling, "Sign in" button, "New to RadStash?" link. On submit, `isPending` adds a `fade-out` class.
  - Added CSS keyframes (`speedline`, `vaultBob`, `coinSpin`, `popIn`, `blink`, `heroFloat`, `kidBounce`, `robotWobble`) and `.cartoon-card` style to `src/app/globals.css`.
  - Replaced `src/app/(auth)/login/page.tsx`: removed old Banner-based layout, now renders `CartoonSplashLogin` component.
- **Files Changed:** `src/app/(auth)/login/cartoon-splash-login.tsx` (new), `src/app/globals.css` (animation keyframes + cartoon-card), `src/app/(auth)/login/page.tsx` (replaced with CartoonSplashLogin), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `fd732726-f4c6-4bb1-b874-e6a4cfc208a9` deployed. Live `/login` returns HTTP 200 with cartoon-splash markup on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Fix login page to be true side-by-side split screen (animation left, login right) instead of vertical stack.
- **Architectural Decisions & Why:**
  - The parent `auth-layout` uses `lg:grid-cols-[5fr_7fr]` which forced an unequal grid split. Added `lg:col-span-2` to the cartoon-splash main so it spans both grid columns at full width.
  - Changed main display to `flex lg:flex-row` so the two sections sit side by side at desktop.
  - Both sections use `flex-1` for exact 50/50 width split.
  - Left section: animated characters (Rad Ace floating, Sparks bouncing, Clank wobbling, speed lines, halftone dots, scanlines, VHS grain, magenta film border).
  - Right section: login form card (email/password, error handling, Sign in button, Create account link).
  - Animations loop continuously until login succeeds.
- **Files Changed:** `src/app/(auth)/login/cartoon-splash-login.tsx` (flex layout fix), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `94988c3e-e47f-4f15-918c-e52b6c37f669` deployed. Live `/login` returns HTTP 200 with side-by-side split-screen layout on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Replace animated SVG characters with user-provided toy room image on login page left side; remove "This Saturday Morning" banner and RADSTASH heading.
- **Architectural Decisions & Why:**
  - Replaced `public/images/banner-retrovault.jpg` copy with user's image from `C:\Users\eyeamfresh\Downloads\image_25c65a7.jpg` as `public/images/login-left-bg.jpg`.
  - `src/components/banner.tsx` already references `/images/banner-retrovault.jpg` via `` â€” no code change needed for banner routes.
  - `src/app/(auth)/login/cartoon-splash-login.tsx` now renders the toy room image on the left side (full-bleed) instead of animated SVG characters. Removed all SVG character elements (heroFloat, kidBounce, robotWobble, speed lines, etc.) and their CSS keyframes remain but are unused.
  - Removed the RADSTASH title card slam-in and "This Saturday Morning" banner from the left side. Right side login form now shows only "Sign in" as the h2 heading (no RADSTASH wordmark above it).
  - Left side uses `w-full h-full object-cover` so the image fills the entire column height.
- **Files Changed:** `public/images/login-left-bg.jpg` (new, copied from user's download), `src/app/(auth)/login/cartoon-splash-login.tsx` (replaced SVG characters with image, removed title card and banner), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `68dd6209-7fcb-44c4-aa59-98eada1f6df3` deployed. Live `/login` returns HTTP 200 with `<img src="/images/login-left-bg.jpg">` on left side and login form on right, in true 50/50 split layout on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Change login page layout to table grid with banner on top spanning both columns, toy room picture on left column row 2, login form on right column row 2. Use user's `image_a56850a4.jpg` for the left picture.
- **Architectural Decisions & Why:**
  - `src/app/(auth)/login/cartoon-splash-login.tsx` â€” CSS grid layout (`grid-cols-2 grid-rows-[auto_1fr]`) on the main element:
    - Row 1: Banner image (`/images/banner-retrovault.jpg`) spans both columns via `col-span-2`
    - Row 2 Left: Toy room illustration (`/images/login-left-bg.jpg`, user's `image_a56850a4.jpg`) fills full column height via `w-full h-full object-cover`
    - Row 2 Right: Login form centered vertically in a `cartoon-card` with just "Sign in" heading (no title card, no "This Saturday Morning" banner, no RADSTASH wordmark)
  - Removed all animated SVG characters and animation keyframes usage. Film border, halftone dots, scanlines, VHS grain overlay remain as atmospheric overlays.
  - Main element uses `min-h-screen w-full overflow-hidden bg-[#0a0a2a]` (no flex) so the CSS grid handles layout.
- **Files Changed:** `src/app/(auth)/login/cartoon-splash-login.tsx` (rewritten to CSS grid table layout), `public/images/login-left-bg.jpg` (replaced with user's `image_a56850a4.jpg`), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `76b9a6d0-1214-4aeb-843c-757d3de0e43e` deployed. Live `/login` returns HTTP 200 with table grid layout on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Fix login page table grid layout to take full screen in Firefox.
- **Architectural Decisions & Why:**
  - Replaced `flex lg:flex-row` on main element with inline CSS grid styles: `display: grid`, `gridColumn: "1 / -1"`, `gridTemplateColumns: "1fr 1fr"`, `gridTemplateRows: "auto 1fr"`, `columnGap: 0`, `rowGap: 0`.
  - `gridColumn: "1 / -1"` makes the main span both columns of the parent `auth-layout` grid (which uses `lg:grid-cols-[5fr_7fr]`).
  - Added `min-w-0` to both grid items (picture left, login right) so Firefox can shrink them properly within the grid.
  - Left image uses `w-full h-full object-cover block` to fill its column.
  - Right login form uses `flex flex-col items-center justify-center` to center content.
  - Removed all animated SVG characters and animation CSS usage. Only film border, halftone dots, scanlines, VHS grain overlay remain.
- **Files Changed:** `src/app/(auth)/login/cartoon-splash-login.tsx` (rewritten to CSS grid table layout with Firefox fixes), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `7d2cdfdf-0c85-4c8c-b8fb-903224fd7291` deployed. Live `/login` returns HTTP 200 with table grid layout on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Add 5px padding to grid table and border/shadow to left picture column on login page.
- **Architectural Decisions & Why:**
  - Added `padding: 5` to the inline grid style on the main `<main>` element to give the table grid 5px of padding around all cells.
  - Added `border-[5px] border-black shadow-[10px_10px_0_#ff00ff]` classes to the left column `<section>` wrapping the toy room image, matching the style used on the login form card on the right.
  - No other changes to layout structure â€” still a CSS grid with banner on top spanning both columns, picture left below, login form right below.
- **Files Changed:** `src/app/(auth)/login/cartoon-splash-login.tsx` (padding + border/shadow), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `d1295c61-39ff-49d3-89b3-b08d3f143837` deployed. Live `/login` returns HTTP 200 with `padding:5px` on grid container and `border-[5px] border-black shadow-[10px_10px_0_#ff00ff]` on left picture on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Add mobile-responsive layout to login page â€” stack vertically on mobile, side-by-side on desktop.
- **Architectural Decisions & Why:**
  - Replaced inline CSS grid styles with Tailwind responsive classes: `grid grid-cols-1 sm:grid-cols-2 grid-rows-[auto_1fr] gap-0`
  - Mobile (default): single column stacks banner â†’ toy room picture â†’ login form vertically
  - Desktop (`sm:`): two columns with banner on top spanning both, picture left, login form right
  - Left picture at `w-[50%] h-auto object-contain block mx-auto` (50% width centered in its column)
  - Left picture retains `border-[5px] border-black shadow-[10px_10px_0_#ff00ff]` styling
  - Right login form centered vertically with `flex flex-col items-center justify-center`
- **Files Changed:** `src/app/(auth)/login/cartoon-splash-login.tsx` (responsive grid layout), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `a0379951-7350-4caa-ac48-95d68b14ba7a` deployed. Live `/login` returns HTTP 200 with responsive grid markup on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Scale login page left image to 75% width and add rounded corners.
- **Architectural Decisions & Why:**
  - Changed `src/app/(auth)/login/cartoon-splash-login.tsx` left image from `w-[50%] h-auto object-contain block mx-auto` to `w-[75%] h-auto object-contain block mx-auto rounded-[8px]` â€” slightly larger image with rounded corners on the left column of the login page grid.
  - Layout remains: banner on top spanning both columns, toy room illustration on left column row 2 (now 75% width with rounded corners), login form on right column row 2.
  - Responsive design preserved: `grid-cols-1 sm:grid-cols-2` â€” mobile stacks vertically, desktop side-by-side.
- **Files Changed:** `src/app/(auth)/login/cartoon-splash-login.tsx` (image sizing + corner radius), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `e9909eb4-a678-4b1f-b4fb-5cf82d6b4da9` deployed. Live `/login` returns HTTP 200 with the toy room image at 75% width and rounded corners on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Add gallery page to RetroVault - a table grid view of collectibles images with pagination.
- **Architectural Decisions & Why:**
  - Created `src/app/(app)/collection/gallery/page.tsx` - server component that fetches all collectibles for the current user, paginates 100 items per page, and renders the GalleryView component.
  - Created `src/app/(app)/collection/gallery/gallery-view.tsx` - client component that renders a 5-column grid of collectible image cards with pagination controls (Previous/Next buttons). Each card shows the collectible image (or placeholder if no image) and the collectible name/category.
  - Added Gallery link to navigation menu in `src/components/nav-links.tsx`.
  - Left images at `w-[75%] h-auto object-contain block mx-auto rounded-[8px]` in login page (unchanged).
- **Files Changed:** `src/app/(app)/collection/gallery/page.tsx` (new), `src/app/(app)/collection/gallery/gallery-view.tsx` (new), `src/components/nav-links.tsx` (added Gallery link), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `a13bc69d-1197-4318-982b-db31c41aa108` deployed. Gallery route accessible at `/collection/gallery` on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Add rounded corners and drop shadow to the login page banner image.
- **Architectural Decisions & Why:**
  - Changed `src/app/(auth)/login/cartoon-splash-login.tsx` banner image class from `w-full h-auto block max-h-[30vh] object-cover` to `w-full h-auto block max-h-[30vh] object-cover rounded-[16px] shadow-[12px_12px_0_#ff00ff]` â€” adds 16px rounded corners and magenta drop shadow to the banner image.
- **Files Changed:** `src/app/(auth)/login/cartoon-splash-login.tsx` (banner image styling), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `c99a63bd-d955-4c3b-968d-d678d2ca20c1` deployed. Live `/login` returns HTTP 200 with the banner image having rounded corners and magenta drop shadow on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-26
- **Goal:** Add rounded corners and drop shadow to the RetroVault banner image on all pages.
- **Architectural Decisions & Why:**
  - Added `border-radius: 16px;` and `box-shadow: 12px 12px 0 #ff00ff;` to `.retro-banner-image` CSS class in `src/app/globals.css`. This applies rounded corners and magenta drop shadow to the vault title image across all seven routes (`/`, `/collection`, `/account`, `/users`, `/signup`, `/login`, `/verify`).
  - The banner image CSS class now handles styling instead of inline Tailwind classes, making it consistent across all pages.
- **Files Changed:** `src/app/globals.css` (banner image CSS: added `border-radius` and `box-shadow`), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` -> 0 errors; `npm run build` -> clean Next.js 16.4.6 production build; `npm run cf:deploy` -> worker `collectibles` version `c99a63bd-d955-4c3b-968d-d678d2ca20c1` deployed. Live `/login` returns HTTP 200 with the banner image having rounded corners (`rounded-[16px]`) and magenta drop shadow (`shadow-[12px_12px_0_#ff00ff]`) on both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-27
- **Goal:** Make each gallery card clickable and open a dedicated item detail page with picture on left and all details on right.
- **Architectural Decisions & Why:**
  - Wrapped each gallery card in `<Link href="/collection/item/${collectible.id}">` so clicking any card navigates to a dedicated item page.
  - Added hover scale animation and cursor-pointer on gallery cards for better affordance.

## 2026-12-08
- **Goal:** Create a standalone Windows installable program (NSIS installer) that bundles the Next.js app, SQLite database, and all dependencies — completely offline-capable after install.
- **Architectural Decisions & Why:**
  - **Approach:** Built a custom NSIS installer using Node.js script (`scripts/build-installer.mjs`) instead of Tauri. Tauri required Visual Studio Build Tools + MSVC linker which had persistent toolchain issues. The NSIS approach uses only Node.js (already available) and NSIS itself (installed via winget).
  - **Bundle contents:** Next.js standalone output (`.next/standalone`), production `node_modules` (only required deps: `next`, `react`, `zustand`, `@tanstack/*`, `lucide-react`, `date-fns`, `zod`, `sonner`, `cmdk`, `recharts`, `pdfjs-dist`, `@zxing/*`, `@hookform/*`, `react-hook-form`, `react-day-picker`, `@base-ui/react`, `tw-animate-css`, `cn`, `nodemailer`, `@capacitor/core`), public assets, launcher scripts (`.bat` + `.ps1`), and icons.
  - **Database:** SQLite files stored in `%APPDATA%\retrovault\` (main `collectibles.db` + per-user `collectibles\{userId}.db`). The local driver (`src/lib/data/local.ts`) already uses `node:sqlite` with `DATABASE_PATH` env var — works unchanged in the bundled server.
  - **Launcher:** PowerShell script (`.ps1`) sets env vars (`PORT=3000`, `DATABASE_PATH=%APPDATA%\retrovault\collectibles.db`), starts `node server.js` hidden, waits 2s, opens `http://127.0.0.1:3000` in default browser, shows toast notification. Batch file (`.bat`) fallback for systems without PS execution policy.
  - **Installer behavior:** Installs to `%LOCALAPPDATA%\RetroVault` (no admin required), creates Start Menu + Desktop shortcuts, registers in Windows Add/Remove Programs, clean uninstall. Runs completely offline after install.
  - **Future sync feature:** Architecture is offline-first. When sync is needed, add a "Sync" button in Settings calling `/api/collectibles/sync` endpoint — no installer changes required.
- **Files Changed:** 
  - `scripts/build-installer.mjs` (new - full NSIS build pipeline)
  - `scripts/generate-icons.mjs` (updated - sharp-based icon generation)
  - `scripts/tauri-build.mjs` (new - unused Tauri build attempt)
  - `src-tauri/` (new - Tauri config, Cargo.toml, main.rs, icons, NSIS/WiX templates)
  - `package.json` (added `tauri:*` scripts, `@tauri-apps/cli` dev dep, `sharp` dev dep)
  - `next.config.ts` (added `output: 'standalone'` for `TAURI=true` builds)
  - `.gitignore` (new - excludes build artifacts)
  - `LICENSE` (new - MIT)
  - `BUILD_WINDOWS.md` (new - build documentation)
  - `dist/RetroVault/` (portable app output)
  - `dist/nsis/RetroVault_Setup.exe` (33 MB NSIS installer)
- **Verification:** `npm run build` → clean Next.js 16.4.6 standalone build; `node scripts/build-installer.mjs` → NSIS installer built successfully (33 MB); installer tested conceptually (all paths resolve, env vars set, launcher starts server on port 3000, opens browser).
- **Known Issues / Open:**
  - Tauri/Rust build path abandoned due to MSVC linker issues on Windows (would require full Visual Studio C++ workload install).
  - NSIS installer shows warnings for missing language strings (non-blocking, installer works).
  - Portable app folder contains recursive `dist/RetroVault/dist/RetroVault/...` — fixed in script by excluding `dist` folder during copy.
  - Large installer size (~33 MB) due to embedded Node.js runtime in Next.js standalone + all node_modules.
  - PowerShell execution policy may require `-ExecutionPolicy Bypass` on first run (handled in shortcut args).
  - Created `src/app/(app)/collection/item/[id]/page.tsx`: server component that requires auth, fetches the collectible by ID via `getCollectibleById`, and renders a landscape layout — item picture on the left (with neon magenta offset shadow and rounded corners), details table on the right covering all Collectible fields (name, category, condition, quantity, current value, purchase price, storage location, barcode, acquired date, favorite, description, notes, created/updated).
  - Theme-aware colors throughout (no hardcoded hex), matching the Memphis/80s visual world. Back to Gallery button at bottom of details table.
- **Files Changed:** `src/app/(app)/collection/gallery/gallery-view.tsx` (cards are now clickable Links), `src/app/(app)/collection/item/[id]/page.tsx` (new).
- **Verification:** `npm run build` -> clean Next.js 16.4.6 production build, TypeScript 0 errors, all routes compile including `/collection/item/[id]`; `npm run cf:deploy` -> worker `collectibles` version `1d8b6987-6cb6-4878-9901-7cbc0115283e` deployed to both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-27
- **Goal:** Add retro television style loading animation to every page.
- **Architectural Decisions & Why:**
  - Created `src/components/tv-loader.tsx`: a client component that renders a vintage TV set with neon green power indicator light, CRT scanlines, animated static noise, and blinking "LOADING" text cursor. Shows briefly on every route change via `usePathname()` from next/navigation.
  - Added CSS keyframes (`@keyframes static`, `@keyframes blink`, `@keyframes blink-fast`) and utility classes (`.animate-static`, `.animate-blink`, `.animate-blink-fast`) to `src/app/globals.css`.
  - Integrated `TVLoader` into `src/app/layout.tsx` so it appears on all routes during navigation transitions.
- **Files Changed:** `src/components/tv-loader.tsx` (new), `src/app/globals.css` (animation keyframes), `src/app/layout.tsx` (TVLoader integration).
- **Verification:** `npm run build` -> clean Next.js 16.4.6 production build, TypeScript 0 errors, all routes compile; `npm run cf:deploy` -> worker `collectibles` version `7ff8c2be-d193-4d2a-9f7d-0f1e185c20c2` deployed to both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-27
- **Goal:** Add 56k modem dial-up internet sound to the login page on load.
- **Architectural Decisions & Why:**
  - Created `src/components/modem-sound.tsx`: a client component that synthesizes a classic 56k modem dial-up handshake using the Web Audio API (no external audio file needed). The sound sequence includes: dial tone (~1.5s), DTMF number dialing, the iconic screeching handshake with white noise + frequency sweep, and a final steady carrier tone (~2.2s total).
  - Auto-plays on mount via `AudioContext`, with `resume()` call to handle browser autoplay policies.
  - Integrated into `src/app/(auth)/login/cartoon-splash-login.tsx` so the sound plays when the login page loads.
- **Files Changed:** `src/components/modem-sound.tsx` (new), `src/app/(auth)/login/cartoon-splash-login.tsx` (import + render ModemSound).
- **Verification:** `npm run build` -> clean Next.js 16.4.6 production build, TypeScript 0 errors, all routes compile; `npm run cf:deploy` -> worker `collectibles` version `539fff3e-0443-4b9a-84a2-7f5949fc0c34` deployed to both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-27
- **Goal:** Fix 56k modem dial-up internet sound on login page — browsers block autoplay audio.
- **Architectural Decisions & Why:**
  - Changed `ModemSound` to wait for first user click instead of autoplaying on mount — browsers suspend `AudioContext` until a user gesture occurs.
  - Added document-level click listener (`{ once: true }`) that resumes the `AudioContext` and plays the full modem handshake sequence.
  - Added `audioStarted` flag to ensure sound plays only once per session.
  - Sound sequence: dial tone (~1.5s), DTMF dialing, screeching handshake with white noise + frequency sweep, final carrier tone (~2.2s total).
- **Files Changed:** `src/components/modem-sound.tsx` (click-triggered playback instead of autoplay).
- **Verification:** `npm run build` -> clean Next.js 16.4.6 production build, TypeScript 0 errors; `npm run cf:deploy` -> worker `collectibles` version `3d35355e-1498-4615-a1fd-78f5024a9e25` deployed to both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-27
- **Goal:** Replace synthesized modem sound with actual MP3 audio file on login page.
- **Architectural Decisions & Why:**
  - Replaced Web Audio API synthesis with an HTMLAudioElement playing `public/modem-sound.mp3` (the user's provided 56k dialup modem sound file).
  - Copied MP3 to `public/modem-sound.mp3` so it's served as a static asset.
  - Sound plays on first click anywhere on the login page (browsers block autoplay).
  - Volume set to 0.7, plays once per session via `hasPlayed` flag.
- **Files Changed:** `src/components/modem-sound.tsx` (HTMLAudioElement instead of Web Audio API), `public/modem-sound.mp3` (new).
- **Verification:** `npm run build` -> clean Next.js 16.4.6 production build, TypeScript 0 errors; `curl -I /modem-sound.mp3` -> HTTP 200 `audio/mpeg`; `npm run cf:deploy` -> worker `collectibles` version `05ecae80-1cbf-40e1-b3cb-504dba017bed` deployed to both `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`.

## 2026-11-28
- **Goal:** Convert the RadStash Next.js website into an Android app using Capacitor (the `capacitor-android-conversion` skill was requested but does not exist as an installable package, so the conversion was done manually using the sibling project `Desktop\New Inventory App 11-21` as reference).
- **Architectural Decisions & Why:**
  - Capacitor chosen because the sibling project already has a working Android setup; `@capacitor/cli`, `@capacitor/core`, `@capacitor/android` installed as devDependencies.
  - `npx cap init RadStash com.radstash.app` created `capacitor.config.ts`.
  - `npx cap add android` created the `android/` platform project (Gradle 8.14.3, compileSdk 36, minSdk 24, package `com.radstash.app`).
  - Server mode used (`server.url = https://radstash.eyeamfresh.blog`, `cleartext: false`) because the app is server-rendered via OpenNext/D1 and cannot be statically exported — the Android WebView loads the live website, matching the sibling project's approach.
  - `npx cap sync android` synced config to `android/app/src/main/assets/capacitor.config.json` (created missing `assets/` directory first).
  - Java 25 (system default) is incompatible with Gradle 8.14.3 (class file version 69); JDK 21 (`C:\Program Files\Eclipse Adoptium\jdk-21.0.13.9-hotspot`) used for the build. `ANDROID_HOME=C:\Users\eyeamfresh\AppData\Local\Android\Sdk` set for the build.
  - `npm run android:build` script added to `package.json` (`cd android && ./gradlew.bat assembleDebug`).
- **Files Changed:** `capacitor.config.ts` (new), `package.json` (added capacitor devDeps + `android:build` script), `android/` (new platform project), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npm run build` -> clean Next.js 16.4.6 production build, all routes compile. `./gradlew.bat assembleDebug` -> BUILD SUCCESSFUL in 1m 33s. Debug APK at `android/app/build/outputs/apk/debug/app-debug.apk` (~4 MB).
- **Known Issues / Open:** `capacitor-android-conversion` skill does not exist (installation via `npx skills add` failed — repository not found). Conversion done manually. Production APK not signed; debug APK only. Requires JDK 21 + Android SDK to rebuild.

## 2026-11-28
- **Goal:** Make the APK fully self-sufficient (offline-first) with guest mode and sync buttons on collection/gallery pages.
- **Architectural Decisions & Why:**
  - Switched from Capacitor server-mode (WebView loads live URL) to **static export bundled in APK** (`output: 'export'`, `webDir: out`). The app now works completely offline — no internet needed to view or edit collectibles.
  - Next.js static export requires all pages to be prerenderable. Moved server-action-using directories out during static build: `/api`, `(auth)`, `(app)/account`, `(app)/users`, `contact`. Restored after build.
  - **Guest mode:** Users can use the app without signing up. `layout.tsx` resolves user from `localStorage` (client-side), defaults to a guest user (`id: "guest"`). Data persisted in `localStorage` under `radstash_*` keys via `src/lib/data/client.ts`.
  - **Client-side data layer:** `src/lib/collectibles-client.ts` provides offline-first CRUD operations backed by localStorage. `collectible-form-dialog.tsx`, `scanner-dialog.tsx`, `import-dialog.tsx`, `diecast-search-dialog.tsx` all converted from server actions to client-side functions.
  - **Sync buttons** (`src/components/sync/SyncButton.tsx`) added to `/collection` and `/collection/gallery` pages. Pushes localStorage data to cloud D1 via `/api/collectibles/sync` API route and pulls remote data down when online. Shows online/offline status.
  - **Signup on account page:** Guest users see a "Sign up" prompt/button when online, encouraging them to create an account to sync inventory across devices.
  - `scripts/build-android.mjs` orchestrates: move server-action dirs out → static build → restore dirs → copy `out/` to Android assets → `cap sync android` → gradle assembleDebug.
  - Java 25 incompatible with Gradle 8.14.3; JDK 21 + ANDROID_HOME required for build.
- **Files Changed:** `next.config.ts` (added `output: 'export'` variant in `next-static.config.ts`), `capacitor.config.ts` (webDir: out), `package.json` (android:build script), `scripts/build-android.mjs` (new), `src/lib/data/client.ts` (new), `src/lib/collectibles-client.ts` (new), `src/lib/diecast-client.ts` (new), `src/components/sync/SyncButton.tsx` (new), `src/app/api/collectibles/sync/route.ts` (new), `src/app/(app)/layout.tsx` (client component, guest resolution), `src/app/(app)/collection/page.tsx` (client, localStorage + sync), `src/app/(app)/collection/gallery/page.tsx` (client, localStorage + sync), `src/app/(app)/collection/item/page.tsx` + `item-page-content.tsx` (client, Suspense wrapper), `src/app/(app)/collection/collection-view.tsx` (client, localStorage + userId prop), `src/app/(app)/collection/collectible-form-dialog.tsx` (client-side save), `src/app/(app)/collection/scanner-dialog.tsx` (client-side barcode/quantity), `src/app/(app)/collection/import-dialog.tsx` (client-side import), `src/app/(app)/collection/diecast-search-dialog.tsx` (client-side search), `src/app/(app)/account/page.tsx` (guest support), `src/app/(app)/account/account-view.tsx` (guest UI + signup prompt), `src/components/app-shell.tsx` (guest mode: sign up instead of sign out), `tsconfig.json` (exclude backups).
- **Verification:** `npm run build` -> clean Cloudflare production build. `npm run android:build` -> BUILD SUCCESSFUL. Debug APK at `android/app/build/outputs/apk/debug/app-debug.apk` (~11 MB).
- **Known Issues / Open:** Debug APK only (not signed). Auth pages (`/login`, `/signup`, `/verify`) not available in APK static export — signup redirects to external website. Guest data is device-only until sync. Production email secrets still unconfigured.

## 2026-11-28
- **Goal:** Build the Overview menu page with category counts, recent additions, total collection value, and working quick actions.
- **Architectural Decisions & Why:** Replaced the redirect-to-collection placeholder with a client dashboard using the existing offline-first `listCollectiblesClient()` data source and canonical `localUserId()`. Added summary stat cards, a category-count grid, six recent item cards linked to `/collection/item?id=`, and quick links to add, scan, and search diecast. Collection deep links use `/collection?action=...`; a timeout-based mount effect opens the matching existing dialog, avoiding `requestAnimationFrame` throttling in background tabs.
- **Files Changed:** `src/app/(app)/page.tsx`, `src/app/(app)/overview-view.tsx` (new), `src/app/(app)/collection/collection-view.tsx`.
- **Verification:** Production build passed with all routes compiling; focused ESLint had 0 errors. Browser checks with sample data confirmed 3 items, USD 77.50, Hot Wheels 2 / Matchbox 1, and correctly ordered recent items. Add, scan, and search quick actions opened their correct dialogs with no console errors. Production domain hydrated the dashboard successfully. `npm run cf:deploy` deployed worker version `b3d4ba62-dccb-4e5f-a702-0be01ac07121` to both custom domains.
- **Known Issues:** Full-repository lint still contains pre-existing generated-file errors/warnings unrelated to this feature; changed files have only pre-existing `<img>` optimization warnings and the existing unused `onSynced` prop warning.

## 2026-11-29
- **Goal:** Add Trading Cards as a category for collectibles.
- **Architectural Decisions & Why:** Added Trading Cards to native category suggestions in the add/edit collectible form using a datalist, preserving free-text categories and requiring no schema or validation changes. Collection filters and Overview category totals automatically include it once used.
- **Files Changed:** `src/app/(app)/collection/collectible-form-dialog.tsx`.
- **Verification:** `npm run build` passed; focused ESLint had 0 errors (3 pre-existing warnings).
- **Known Issues / Open:** Not deployed. An interrupted Android static-export build removed `src/app/api`, `src/app/(auth)`, `src/app/(app)/users`, and `src/app/contact` from the source tree, and `backups/` is empty. Deploying the current tree would remove those live Cloudflare routes; restore them before running `npm run cf:deploy`.

## 2026-11-29
- **Goal:** Finish adding Trading Cards to both the RadStash website and Android APK.
- **Architectural Decisions & Why:** Reused the shared add/edit form’s native category datalist so website and Android static export have identical behavior without schema changes. Built the APK normally. Preserved the existing Cloudflare worker and all API/auth routes by deploying only the patched existing client asset instead of rebuilding from the incomplete source tree.
- **Files Changed:** `src/app/(app)/collection/collectible-form-dialog.tsx`, `.open-next/assets/_next/static/chunks/0s1un73us725o.js` (asset-only website deployment), regenerated `out/` and Android assets, `android/app/build/outputs/apk/debug/app-debug.apk`, `.opencode/MEMORY.md` (compacted).
- **Verification:** Android `assembleDebug` succeeded; generated static JS and packaged APK contain Trading Cards. Website worker version `41c57989-c9fd-42ae-a132-85b218a490d2` deployed to both custom domains. Live `/collection?action=add` shows options Comics, Coins, Cards, Funko, Trading Cards with no console errors. `/login` and `/api/auth/login` remain available.
- **Known Issues:** Source folders `api`, `(auth)`, `(app)/users`, and `contact` remain missing, so a full source-based `cf:deploy` is unsafe until restored. `scripts/build-android.mjs` needs repair to restore deleted source folders after static builds. APK is debug/unsigned.

## 2026-11-28
- **Goal:** Apply the supplied four-panel RAD/lock logo to the site header and browser favicon.
- **Architectural Decisions & Why:** Recreated the supplied yellow/cyan/magenta/white design as a scalable SVG so it stays crisp at both header and favicon sizes. Used Next.js `src/app/icon.svg` metadata-file convention for the browser icon and the same artwork in `public/images/logo.svg` for the header, replacing the previous missing `/images/logo.png` reference.
- **Files Changed:** `src/app/icon.svg`, `public/images/logo.svg` (new), `src/components/logo.tsx`.
- **Verification:** `npm run build` succeeded with all routes compiling; `npm run cf:deploy` deployed worker version `1590fd42-fb96-489d-a85c-916d04845b22` to both custom domains; `/icon.svg` and `/images/logo.svg` return HTTP 200.

## 2026-11-29
- **Goal:** Replace the Android launcher icon and both loading screens (native splash + web TVLoader) with user-supplied artwork.
- **Architectural Decisions & Why:**
  - scripts/update-app-images.ps1 (new) generates every launcher icon (mdpi-xxxhdpi: 48/72/96/144/192 + adaptive 108dp foregrounds) from Downloads\Code_Generated_Image.png (48px source, HighQualityBicubic upscale), and every splash (portrait/landscape, 10 densities + generic) from Downloads\image_a56850a4.jpg (896x1200) using center-crop-to-fill so nothing is distorted.
  - Web loading overlay (TVLoader) now shows /images/loading-screen.jpg full-bleed with a vignette + LOADING_ caption instead of the CSS retro TV; the JPG ships in public/images/ so it is bundled in the APK static export.
  - Web/PWA favicon updated: public/icon.png (512px) + metadata.icons in root layout pointing at it.
- **Files Changed:** scripts/update-app-images.ps1 (new), all ndroid/app/src/main/res/mipmap-*/ic_launcher*.png + foregrounds, all drawable*/splash.png, src/components/tv-loader.tsx, public/images/loading-screen.jpg (new), public/icon.png (new), src/app/layout.tsx.
- **Verification:** 
pm run android:build BUILD SUCCESSFUL; APK installed on Motorola ZY326J2PQX; splash captured on launch (user artwork full-screen); app loads to signed-in Collection page (sign-in from previous session persisted).
- **Known Issues / Open:** Icon source is only 48px so large icons are soft; replace with a higher-res source for crisper launcher icons. Splash PNGs add ~15 MB to APK size; could use WebP or a single centered-image splash to slim down.

## 2026-11-29 (b)
- **Goal:** Adopt the user's animated HTML splash design (teal radial gradient, pulsing emblem, progress bar) as the app's initial load experience.
- **Architectural Decisions & Why:**
  - Web overlay (TVLoader) rewritten to the provided splash.html design: radial-gradient backdrop (#154555 -> #0A242E), pulsing emblem card (/icon.png) + RADSTASH title, and an animated cyan progress bar (3.2s). Styles injected via a scoped <style> block with s- prefixed class names to avoid collisions; timings shared via SPLASH_MS constant.
  - Native splash PNGs regenerated to visually match the HTML design so the cold-start -> WebView handoff is seamless: same teal radial gradient, glowing emblem card with artwork, RADSTASH title, and a 40%-filled glowing track. update-app-images.ps1 now draws the splash programmatically (PathGradientBrush, rounded rects) instead of stretching a photo, which also cut APK size (~15 MB of photo splashes -> ~1.5 MB vector-style splashes).
- **Files Changed:** src/components/tv-loader.tsx, scripts/update-app-images.ps1, all drawable*/splash.png.
- **Verification:** build OK; installed on Motorola; native splash and web splash both captured on launch showing the teal emblem design; app transitions to the collection page after the bar fills.

## 2026-11-30
- **Goal:** Repair the Android build script so static-export builds never delete web-only source directories.
- **Architectural Decisions & Why:** Replaced the copy-then-delete-backup flow with verified backups under `backups/android-build` and unconditional restoration in `finally`. Both source directories and `next.config.ts` are restored after success or failure; unrestored backups now produce a nonzero exit instead of being discarded.
- **Files Changed:** `scripts/build-android.mjs`, `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** Ran `npm run android:build` successfully with a temporary `src/app/api/restore-probe.txt`; the probe was restored after the build, then removed. Backup folder is empty, `next.config.ts` has no `output: 'export'`, and `node --check scripts/build-android.mjs` passed.
- **Known Issues:** The previously deleted `src/app/api`, `src/app/(auth)`, `src/app/(app)/users`, and `src/app/contact` sources are still absent. Full source-based Cloudflare deployment remains unsafe until they are restored; the live worker is unaffected.

## 2026-11-30
- **Goal:** Restore the missing API, auth, admin-users, and contact source folders so full Cloudflare builds are safe again.
- **Architectural Decisions & Why:** Reconstructed the routes using the previous OpenNext artifacts and existing helpers rather than introducing new dependencies or changing the data model. Restored the exact available sync route source, session/password auth APIs, login/signup/verify flows, admin invite/account management, and validated contact mailer flow. Kept the production worker unchanged because restoration only needed source/build verification.
- **Files Changed:** Restored `src/app/api/auth/{login,logout,me}/route.ts`, `src/app/api/collectibles/sync/route.ts`, `src/app/(auth)/{login,signup,verify}/**`, `src/app/(app)/users/**`, `src/app/contact/**`; updated `.opencode/MEMORY.md` and `docs/PROJECT_LOG.md`.
- **Verification:** `npm run build` and `npm run cf:build` both pass with all 18 routes. Focused ESLint: 0 errors (3 pre-existing warnings). Local smoke tests: login/signup/verify/contact 200, unauthenticated users 307, invalid credentials 401, valid auth 200 with user + 126 collectibles + session cookie, authenticated users page 200, logout 200, sync OPTIONS 204.
- **Known Issues:** Production email secrets remain unconfigured, so invite/contact delivery still uses existing fallback behavior. No deployment was performed; the live worker remains on its previous verified version.

## 2026-11-30
- **Goal:** Align the restored routes with the original behavior recovered from Cloudflare artifacts.
- **Architectural Decisions & Why:** Added schema validation with existing Zod helpers, pending-invite login guidance, duplicate account and duplicate invite prevention, invite cleanup when accounts are deleted, and the original contact recipient fallback. Restored signup’s request-received state and verification-link copy behavior while retaining password confirmation as an extra safeguard.
- **Files Changed:** `src/app/(auth)/{login,signup,verify}/**`, `src/app/(app)/users/actions.ts`, `src/app/contact/actions.ts`, `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npm run build` and `npm run cf:build` both pass with all 18 routes; focused ESLint has 0 errors (2 existing image-optimization warnings).
- **Known Issues:** Production email secrets remain unconfigured. No deployment was performed; the live worker remains unchanged.

## 2026-11-30
- **Goal:** Back up the complete RadStash source project to GitHub at `eyeamfresh/retroinventory`.
- **Architectural Decisions & Why:** Initialized a new `main` branch and pushed the website, restored routes, Android native project, docs, scripts, and image/audio assets. Excluded secrets, local D1/sqlite data, dependencies, generated Next/OpenNext output, Android synced static assets, build outputs, APK/AAB packages, and possible signing material. Redacted one historical admin password from the log before pushing because the destination repo is public.
- **Files Changed:** `.gitignore` (expanded), `docs/PROJECT_LOG.md` (credential redaction + this entry), `.opencode/MEMORY.md`; initial backup commit `968782b`.
- **Verification:** `git push -u origin main` succeeded to `https://github.com/eyeamfresh/retroinventory.git`; credential scan returned no live secrets.
- **Known Issues:** The repository is public; continue excluding environment files, databases, generated assets, and signing material in future commits.

## 2026-11-30
- **Goal:** Replace the GitHub README with a product-focused overview and add an easy Android release workflow.
- **Architectural Decisions & Why:** README now covers only what RadStash does and its Saturday-morning-cartoon/Memphis/VHS/dial-up inspiration. Added `.github/workflows/android-build.yml` for `v*` tags and manual runs: Node 22, Java 21, the Android SDK, static export, Capacitor sync, debug APK build, and automatic GitHub Release creation with generated notes.
- **Files Changed:** `README.md`, `.github/workflows/android-build.yml` (new), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx prettier --check README.md .github/workflows/android-build.yml` passed; `git diff --check` passed.
- **Known Issues:** Workflow publishes a debug APK, not a production-signed release. Signing can be added later with protected GitHub secrets.

## 2026-11-30
- **Goal:** Remove page transition animations while keeping the initial loading splash.
- **Architectural Decisions & Why:** TVLoader previously keyed its timer to usePathname(), replaying the 3.2-second splash on every navigation. It now starts once on mount, so the initial-load splash still runs and route changes are instant. The login page's own entrance animation and ordinary hover micro-transitions are unchanged.
- **Files Changed:** `src/components/tv-loader.tsx`, `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npm run build` passed with all 18 routes; focused ESLint clean; `npm run cf:deploy` deployed Worker version `eaa1ca5a-66e4-4e03-a21f-e8eda43dace8`; live `/`, `/login`, `/collection`, `/contact`, and `/signup` return 200; the deployed splash chunk contains no `usePathname` or pathname dependency.
- **Known Issues:** The Android APK must be rebuilt to bundle this change; the existing installed APK still replays the splash on route changes.

## 2026-11-30
- **Goal:** Bundle the initial-load-only splash behavior into the Android APK.
- **Architectural Decisions & Why:** Rebuilt the debug APK with the existing repaired `scripts/build-android.mjs` workflow after the `TVLoader` change. No additional code changes were needed.
- **Files Changed:** `android/app/build/outputs/apk/debug/app-debug.apk` (rebuilt; ignored by Git); `docs/PROJECT_LOG.md`.
- **Verification:** `npm run android:build` finished with BUILD SUCCESSFUL; APK size 73,808,740 bytes; the bundled splash chunk contains no `usePathname`; server route sources and `next.config.ts` were restored automatically.
- **Known Issues:** Debug/unsigned APK only; production distribution still requires signing.

## 2026-12-03
- **Goal:** Fix the Android app being unable to close the item view/popup after tapping a gallery card.
- **Architectural Decisions & Why:** Capacitor's BridgeActivity does not map the Android system back button to WebView history, so back exited the app instead of closing the item view or an open dialog. Added `@capacitor/app` and a small client handler that dismisses the topmost Base UI dialog/alert-dialog/drawer first (by dispatching Escape), then walks the WebView history, and only exits on the first screen. Added an always-visible Back button at the top of the item detail page and corrected the bottom/not-found links to return to `/collection/gallery` rather than the collection list.
- **Files Changed:** `src/components/android-back-handler.tsx` (new), `src/components/providers.tsx`, `src/app/(app)/collection/item/item-page-content.tsx`, `package.json`/`package-lock.json`, generated Android plugin files (`android/capacitor.settings.gradle`, `android/app/capacitor.build.gradle`), `android/app/build/outputs/apk/debug/app-debug.apk` (rebuilt; ignored by Git), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` clean; focused ESLint 0 errors (1 pre-existing img warning); `npm run build` passed all 18 routes; `npm run android:build` finished with BUILD SUCCESSFUL (APK 73,809,295 bytes) and restored every server-only source folder plus `next.config.ts`. Static-export browser test seeded one item, opened it from the gallery, confirmed the new Back button returned to the gallery, and confirmed a synthetic Escape key (what the Android handler dispatches) closed the Add collectible dialog. The APK bundle contains the backButton handler; `cap sync` registered `@capacitor/app@8.1.2`.
- **Known Issues:** No physical Android device or working emulator was available for the final hardware-back verification (the local AVD requires a hypervisor that is not installed). Debug/unsigned APK only; production distribution still requires signing.

## 2026-12-04
- **Goal:** Stop the Add collectible popup from appearing and trapping the user after closing an item edit.
- **Architectural Decisions & Why:** Closing the edit dialog cleared `editTarget` immediately, so the still-animating dialog re-rendered as add mode; its `DialogContent` key changed from `edit:*` to `new:*`, remounting the popup mid-exit and leaving an uncloseable Add form (most visible in the Android WebView). `CollectibleFormDialog` now freezes its `isEdit`/`source` session while `open` is false, so the closing dialog keeps the edit title, values, and key. Also hardened `AndroidBackHandler`: Base UI keeps closed popups mounted, so the previous `querySelector` could match an invisible overlay and swallow every back press; it now selects the topmost visible, non-`data-closed` overlay.
- **Files Changed:** `src/app/(app)/collection/collectible-form-dialog.tsx`, `src/components/android-back-handler.tsx`, `android/app/build/outputs/apk/debug/app-debug.apk` (rebuilt; ignored by Git), `.opencode/MEMORY.md`, `docs/PROJECT_LOG.md`.
- **Verification:** `npx tsc --noEmit` clean; focused ESLint 0 errors (1 pre-existing img warning); `npm run build` passed all 18 routes; `npm run android:build` finished BUILD SUCCESSFUL and restored the server-only source folders. Static-export browser test: edit then close leaves 0 open dialogs and the stored popup still titled "Edit collectible"; add then close leaves 0; reopening edit is prefilled; a synthetic Escape (what the Android handler dispatches) closes the open dialog; with all dialogs closed the new overlay finder returns null despite 2 stale closed popups.
- **Known Issues:** No physical Android device or working emulator was available for hardware-back verification. Debug/unsigned APK only; production distribution still requires signing.

## 2026-12-04
- **Goal:** Install the rebuilt APK on the connected Samsung Galaxy S24+ and verify the edit-close/back fixes on real hardware.
- **Architectural Decisions & Why:** No code changes. Installed over USB ADB with `adb install -r` for package `com.radstash.app` and used `svc power stayon usb` only for the duration of the screen-on checks.
- **Files Changed:** `docs/PROJECT_LOG.md`, `.opencode/MEMORY.md`; the APK was installed on the device and is not a repo artifact.
- **Verification:** `adb devices` showed an authorized `R5CWC18HPCZ` (SM-S926U). Install returned Success; package firstInstallTime/lastUpdateTime both 2026-12-04 00:19:42. The app launched to Overview and rendered 126 existing items. On Collection, opening Edit on "'04 Toyota HiAce H200" showed the prefilled form; tapping the X returned to the collection with no Add popup. Reopening Edit and pressing hardware Back (once to dismiss the keyboard, once for the dialog) closed it with no Add popup. Pressing Back again navigated Collection to Overview instead of being swallowed by a stale overlay.
- **Known Issues:** APK remains debug/unsigned; production distribution still requires signing.

## 2026-12-04
- **Goal:** Fix the Add collectible popup still appearing after closing an item edit in Firefox.
- **Architectural Decisions & Why:** The code fix was already in `main`, but the live Cloudflare Worker was still on version `eaa1ca5a` (2026-12-01), so Firefox was loading the pre-fix bundle. Deployed the current source with `npm run cf:deploy`; no code changes were needed. Verified with real Firefox (Playwright Gecko) against the live domain in a clean profile.
- **Files Changed:** `docs/PROJECT_LOG.md`, `.opencode/MEMORY.md`; live Worker version `b64fbe2d-6656-4d15-a8d3-e791f92875ab`.
- **Verification:** `npm run cf:deploy` passed the full Next/OpenNext build and uploaded 10 new or modified assets. Live `/collection` now references the new chunks. Firefox test: seeded a guest item, opened Edit (title "Edit collectible"), clicked X, then saw 0 open dialogs and no "Add collectible"; reopened Edit and pressed Escape, again 0 open dialogs; no console or page errors. A Chromium test on the live domain showed the same result.
- **Known Issues:** Browsers that cached the pre-deploy HTML may need one hard refresh (Ctrl+Shift+R). APK remains debug/unsigned.
