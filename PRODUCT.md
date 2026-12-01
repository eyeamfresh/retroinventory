# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- Collectors cataloging and maintaining their own physical collectibles.
- Members who need a fast, durable record of items, photos, values, quantities, condition, locations, favorites, barcodes, and notes.
- Administrators who manage member accounts and inspect application-level user records.

## Product Purpose
RetroVault is a personal collectibles catalog for recording ownership details, seeing collection value at a glance, and finding any item quickly. Success means a collector can add, edit, search, browse, and import their collection without losing work after a refresh or between devices.

## Positioning
RetroVault combines a visual-first collection browser with durable per-user ownership records and spreadsheet portability. The interface prioritizes seeing real items in context rather than behaving like a generic row-based inventory table.

## Operating Context
- A web application used in desktop and mobile browsers, hosted at `https://fresh.collections.eyeamfresh.blog`.
- Collections may contain many items, so browsing, search, alphabetical navigation, favorites, and item identification must remain fast.
- Collectors may import or export spreadsheet work; XLSX import must validate data and deduplicate by barcode.
- Users work in signed-in sessions, and each user's records remain scoped to their account.
- The production data store is Cloudflare D1; local development uses SQLite-backed data adapters.

## Capabilities and Constraints
- Authentication, email verification, profile editing, avatar management, and role-based administration.
- Collection CRUD with photos, descriptions, quantity, condition, acquisition date, purchase price, current value, currency, storage location, favorites, barcodes, and notes.
- Search, alphabetical index navigation, favorites, item editing, barcode scanning, diecast search, and XLSX import with preview/validation.
- Profile name and avatar changes save immediately and persist after refresh.
- Item image containers are `128 × 128` pixels and the collection page retains a 90/10 main-content-to-index split.
- Do not add Next.js middleware or proxy code; the current OpenNext deployment fails authenticated requests when middleware is present.
- Cloudflare/OpenNext deployments require `keep_names: false` in `wrangler.jsonc` to avoid the `next-themes` inline-script `__name` error.
- Production email delivery is not configured; verification links are shown in the interface and public signup is effectively open.

## Brand Commitments
- The product name is **RetroVault**.
- The supplied dark and daytime reference screenshots are binding direction for a complete visual-world replacement.
- Dark mode uses a deep purple/black textured ground, fluorescent-yellow editorial panels, magenta/cyan accents, hard black rules, and oversized condensed display typography.
- Daytime mode uses a turquoise/cyan architectural grid, lilac fields, white/yellow/blue/magenta collage panels, and bold black typography.
- Existing product behavior, content, D1 data, routes, import workflow, and profile persistence must remain intact during visual replacement.
- The separate FreshStock worker and site must not be modified.

## Evidence on Hand
- Live application: `https://fresh.collections.eyeamfresh.blog`.
- Binding dark reference: `C:\Users\eyeamfresh\Pictures\Screenshots\Screenshot 2026-11-24 193053.png`.
- Binding daytime reference: `C:\Users\eyeamfresh\Pictures\Screenshots\Screenshot 2026-11-24 193308.png`.
- Existing collection data and user records in Cloudflare D1 (`collectibles`, ID `d47d16e3-0021-42b8-b8d4-55877429f954`).
- Verified XLSX import, profile persistence, 90/10 collection layout, theme switching, lint, build, and Cloudflare deployment from the project history in `.opencode/MEMORY.md` and `docs/PROJECT_LOG.md`.
- No customer testimonials, performance claims, pricing claims, or third-party inventory integrations are available; future work must not fabricate them.

## Product Principles
1. **Collection first.** Real objects and their images remain the center of the experience.
2. **Durable by default.** Saves, imports, and profile changes survive refresh and deployment.
3. **Fast to locate.** Search, favorites, and alphabetical navigation remain available without sacrificing visual expression.
4. **Portable ownership records.** XLSX import and export support make the catalog usable outside the app.
5. **One coherent system.** Every route and control should feel like part of the same RetroVault world in both themes.

## Accessibility & Inclusion
Preserve semantic HTML, keyboard operation, visible focus, legible contrast, reduced-motion accommodations, and touch-friendly controls in both themes. Theme switching must remain usable without relying on color alone.
