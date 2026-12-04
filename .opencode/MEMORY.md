# Project Memory — RadStash / collectiblesapp

## Conflicts / Notes
- **Resolved:** Autonomous execution wins for coding work. “Show list for approval” applies only to standalone memory-extraction requests, not implementation tasks.
- **Resolved:** Canonical memory file is `.opencode/MEMORY.md`; generic templates mentioning root `MEMORY.md` do not change that location.
- **Resolved:** `README.md` is now a concise product overview covering app capabilities and retro inspiration; it no longer duplicates `AGENTS.md`.

## Decisions Made
- **Product:** RetroVault was renamed **RadStash**, a physical-collectibles catalog. Core records include category, photos, quantity, condition, dates, prices/value, currency, location, favorite, barcode, and notes.
- **Cloud:** Cloudflare worker `collectibles` serves `fresh.collections.eyeamfresh.blog` and `radstash.eyeamfresh.blog`. D1 database `collectibles` ID: `d47d16e3-0021-42b8-b8d4-55877429f954`.
- **Deployment constraints:** Do not add Next.js middleware/`src/proxy.ts`; OpenNext’s cookie-parser ESM issue breaks cookie-bearing requests. HTTPS redirects stay in `next.config.ts`. Keep `keep_names: false` in `wrangler.jsonc` to avoid the `next-themes` `__name` error. After `npm run cf:deploy`, browsers can serve cached HTML; hard refresh (Ctrl+Shift+R) before judging a live fix.
- **Theming:** Runtime colors use `--theme-*` variables and `html[data-theme="dark"]`; literal colors inside `@theme inline` cannot switch at runtime.
- **Android:** Capacitor uses a bundled static export (`webDir=out`) with **no `server.url`**, so the APK works offline. Build with `npm run android:build`, JDK 21, and `ANDROID_HOME`; Java 25 is incompatible with the current Gradle setup.
- **Offline identity:** Guest data uses canonical user ID `guest` via `resolveLocalUserId()` and localStorage keys prefixed `radstash_`. Signed-in local users replace the guest ID.
- **Cloud sync/auth:** Sync auto-provisions only `local@radstash.app`; API routes require CORS `*` for Capacitor. `/api/auth/me`, `/api/auth/login`, and `/api/auth/logout` support in-app sign-in and collection merging.
- **Android back navigation (2026-12-03):** `@capacitor/app` handles the system back button: close the topmost Base UI dialog/drawer first, then walk WebView history, then exit. The item detail page has a top Back button, and its gallery links target `/collection/gallery`.
- **Android dialog sessions (2026-12-04):** `CollectibleFormDialog` freezes its add/edit mode and source while closing, so clearing the edit target cannot morph the exiting dialog into the Add form. `AndroidBackHandler` ignores hidden/`data-closed` Base UI popups and only dismisses the topmost visible overlay.
- **Offline UX:** Account is client-rendered; gallery items use `/collection/item?id=...`; add/edit dialogs refresh collection data on close. Native barcode scanning uses Capacitor Camera + canvas + ZXing; web uses live video.
- **Overview:** `/` is a dashboard with totals, estimated value, category counts, six recent items, and quick links. `/collection?action=add|scan|search` opens the matching dialog.
- **Trading Cards:** Added as a native category suggestion in the shared add/edit form, preserving free-text categories. Website and Android both include it.
- **Artwork/splash:** User artwork drives app icons and splash screens. `scripts/update-app-images.ps1` regenerates them; `TVLoader` runs the 3.2-second splash only on the initial app load (no longer on route changes) and hides the native splash with `fadeOutDuration`.
- **Website category deployment:** Worker version `41c57989-c9fd-42ae-a132-85b218a490d2` updated only the existing client asset, preserving all live server routes. Live form verification shows Comics, Coins, Cards, Funko, and Trading Cards.
- **Android category build:** Debug APK rebuilt at `android/app/build/outputs/apk/debug/app-debug.apk`; bundled JS contains Trading Cards.
- **GitHub backup (2026-11-30):** Source and native assets backed up to public repo `https://github.com/eyeamfresh/retroinventory` on `main`. Secrets, local databases, dependencies, OpenNext/Next build output, Android generated assets, APKs, and possible signing material are excluded. One historical admin password in `docs/PROJECT_LOG.md` was redacted before the initial push.
- **GitHub Releases (2026-11-30):** `.github/workflows/android-build.yml` builds and attaches the Android debug APK for `v*` tags or manual `workflow_dispatch` runs. CI uses Node 22, Java 21, the Android SDK, the static-export config, and `softprops/action-gh-release@v2`.

## Standing Preferences & Rules
- [HIGH] Read this file before planning/editing; append confirmed decisions after features; keep it concise and factual.
- [HIGH] Maintain append-only `docs/PROJECT_LOG.md` with Goal, Decisions & Why, Files Changed, and Known Issues. Never rewrite past entries.
- [HIGH] Next.js 16.4.6 differs from training data; consult `node_modules/next/dist/docs/` when needed. Do not hand-edit the generated Next.js rules block in `AGENTS.md`.
- [HIGH] Work autonomously: implement, build, test, fix, and verify without routine confirmation. Pause only for credentials, destructive production actions, or genuine ambiguity.
- [HIGH] Install only open-source or free tools.
- [LOW] “Save to memory” triggers a dated memory summary.

## Stack
- Next.js 16.4.6, React 19, TypeScript, Tailwind 4/Turbopack, Base UI, lucide-react, next-themes, sonner.
- OpenNext Cloudflare + Wrangler 4.x; D1; `npm run cf:deploy` for normal full deployments.
- Capacitor Android 8 + SplashScreen; static export via `next-static.config.ts`; `scripts/build-android.mjs` orchestrates the APK build.
- Local/offline data: `src/lib/data/client.ts`, `src/lib/collectibles-client.ts`; XLSX, ZXing, nodemailer available.

## Active Context / Next Steps
- **Complete:** Trading Cards is live on both website domains and included in the Android debug APK. Website form, API OPTIONS, login page, and APK bundle were verified.
- **Route transitions removed (2026-11-30):** `TVLoader` is now initial-load-only; navigating between pages no longer replays the 3.2-second splash. Deployed as Worker version `eaa1ca5a-66e4-4e03-a21f-e8eda43dace8`; live routes return 200 and the deployed splash chunk no longer references `usePathname`. The debug APK was rebuilt with the same behavior.
- **Source tree restored (2026-11-30):** Reconstructed `src/app/api`, `src/app/(auth)`, `src/app/(app)/users`, and `src/app/contact` from build artifacts and current helpers. Full Next.js and OpenNext builds compile all 18 routes. Local tests verified login/signup/verify/contact pages, invalid and valid auth responses, session cookies, collection payloads, sync OPTIONS, and the authenticated Users page. Artifact-guided follow-up preserved duplicate account/invite guards, pending-invite login guidance, pending cleanup on deletion, and the contact recipient fallback. No redeployment was required.
- **Build script repaired (2026-11-30):** `scripts/build-android.mjs` now restores all moved source folders and `next.config.ts` in `finally`, on both success and failure. Verified with a full Android build and a temporary restore probe; probe and backups were cleaned afterward. The missing source folders were subsequently restored and the full OpenNext build passes.
- **Android back/popup close (2026-12-03):** Fixed the inability to close the item view or a dialog on Android. Added `@capacitor/app` back handling, a top Back button on item details, and corrected the gallery return links. Hardware-verified 2026-12-04 on a Samsung SM-S926U via ADB: hardware Back closes an open dialog and then navigates Collection → Overview.
- **Edit-close popup (2026-12-04, resolved):** Closing an edit no longer re-renders the dialog as "Add collectible". `CollectibleFormDialog` freezes its mode/source while closing, and `AndroidBackHandler` only dismisses visible overlays. Verified in the static export, on the SM-S926U (X and hardware Back), and in real Firefox + Chromium against live Worker `b64fbe2d-6656-4d15-a8d3-e791f92875ab`. User confirmed fixed on the live site. The earlier Firefox report came from the stale Worker `eaa1ca5a`; a hard refresh may be needed after future deploys.
- **APK:** Debug, unsigned package only. Install/distribute the rebuilt APK to devices as needed; production release requires signing.
- **Email:** Production `RESEND_API_KEY`/`SMTP_*` secrets remain unconfigured; verification links appear in the UI and signup is effectively open.
- **Optional future work:** CSV import/export, close public signup, signed Play Store release, additional native plugins.
