# Project Memory — RadStash / collectiblesapp

## Conflicts / Notes
- **None outstanding.** All prior conflicts resolved.

## Core Decisions

**Product & Stack**
- **RadStash**: Physical-collectibles catalog (category, photos, quantity, condition, dates, prices/value, currency, location, favorite, barcode, notes).
- **Web**: Next.js 16.4.6, React 19, TypeScript, Tailwind 4/Turbopack, Base UI, lucide-react, next-themes, sonner.
- **Cloud**: Cloudflare worker `collectibles` on `fresh.collections.eyeamfresh.blog` + `radstash.eyeamfresh.blog`. D1 database `d47d16e3-0021-42b8-b8d4-55877429f954`. OpenNext + Wrangler 4.x.
- **Android**: Capacitor 8 static export (`webDir=out`, **no `server.url`**). Offline-first APK via `npm run android:build` (JDK 21, `ANDROID_HOME`; Java 25 incompatible). Debug APK only—unsigned.

**Architecture Constraints**
- **No Next.js middleware / `src/proxy.ts`**: OpenNext cookie-parser ESM bug breaks cookie-bearing requests. HTTPS redirects stay in `next.config.ts`.
- **`keep_names: false` in `wrangler.jsonc`**: Prevents `next-themes` `__name` error in production bundle.
- **Runtime theming**: CSS variables `--theme-*` + `html[data-theme="dark"]` selector. Literal colors inside `@theme inline` cannot switch at runtime.
- **After `cf:deploy`**: Browsers may serve cached HTML—hard refresh (Ctrl+Shift+R) before judging a fix.

**Offline Identity & Sync**
- Guest user = canonical ID `guest` via `resolveLocalUserId()`; localStorage keys prefixed `radstash_`.
- Signed-in users replace guest ID.
- Cloud sync auto-provisions only `local@radstash.app`; API routes use CORS `*` for Capacitor WebView.
- Auth routes (`/api/auth/me`, `/api/auth/login`, `/api/auth/logout`) support in-app sign-in and collection merging.

**Android Navigation (2026-12-03/04)**
- `@capacitor/app` back handler: dismiss topmost Base UI dialog/drawer first → walk WebView history → exit.
- Item detail page has a top Back button; gallery links target `/collection/gallery`.
- `CollectibleFormDialog` freezes its add/edit mode and source while closing—clearing `editTarget` cannot morph the exiting dialog into "Add collectible".
- `AndroidBackHandler` ignores hidden/`data-closed` Base UI popups; only dismisses the topmost visible overlay.

**Key Features**
- **Overview (`/`)**: Dashboard with totals, estimated value, category counts, 6 recent items, quick links.
- **Collection**: `/collection?action=add|scan|search` opens the matching dialog. Gallery at `/collection/gallery` with item detail at `/collection/item?id=...`.
- **Trading Cards**: Native category suggestion in shared add/edit form (free-text preserved).
- **Splash**: User artwork drives icons/splash. `scripts/update-app-images.ps1` regenerates. `TVLoader` runs 3.2s splash only on initial load (no route-change replays).
- **XLSX import, ZXing barcode, nodemailer** available. Native camera scan via Capacitor; web uses live video.

## Standing Rules
- [HIGH] Read this file before planning/editing; append confirmed decisions after features; keep concise and factual.
- [HIGH] Maintain append-only `docs/PROJECT_LOG.md` with Goal, Decisions & Why, Files Changed, Known Issues. Never rewrite past entries.
- [HIGH] Next.js 16.4.6 differs from training data; consult `node_modules/next/dist/docs/` when needed. Do not hand-edit the generated rules block in `AGENTS.md`.
- [HIGH] Work autonomously: implement, build, test, fix, verify without routine confirmation. Pause only for credentials, destructive production actions, or genuine ambiguity.
- [HIGH] Install only open-source or free tools.
- [LOW] "Save to memory" triggers a dated memory summary.

## Active Context / Next Steps
- **Trading Cards** live on both website domains and Android debug APK (Worker `41c57989`).
- **Route transitions removed**: `TVLoader` initial-load-only (Worker `eaa1ca5a`); debug APK rebuilt.
- **Source tree restored**: `src/app/api`, `(auth)`, `(app)/users`, `contact` reconstructed from artifacts. Full Next.js + OpenNext builds pass all 18 routes.
- **Android build script repaired**: `scripts/build-android.mjs` restores all moved source folders + `next.config.ts` in `finally` on success/failure.
- **Edit-close popup fixed** (2026-12-04): Verified on live site (Worker `b64fbe2d`), static export, Samsung SM-S926U (hardware back + X), and Firefox/Chromium. Earlier Firefox issue was stale worker cache.
- **APK**: Debug/unsigned only. Production release requires signing.
- **Email**: Production `RESEND_API_KEY`/`SMTP_*` unconfigured; verification links appear in UI; signup effectively open.
- **Optional future work**: CSV import/export, close public signup, signed Play Store release, additional native plugins.