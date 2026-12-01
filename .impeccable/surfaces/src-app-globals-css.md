---
version: 1
slug: "src-app-globals-css"
primary_target: "src/app/globals.css"
related_targets: ["src/app/(app)/collection/collection-view.tsx","src/app/(app)/page.tsx","src/app/(app)/account/account-view.tsx","src/app/(app)/users/users-view.tsx","src/app/(auth)/login/page.tsx","src/app/(auth)/signup/page.tsx","src/app/(auth)/verify/page.tsx","src/components/app-shell.tsx","src/components/ui/button.tsx","src/components/ui/card.tsx","src/components/ui/input.tsx"]
---

# RetroVault — visual-world direction

## Scope and visitor mode
- Scope: the complete RetroVault web application: overview, collection, account, users, login, signup, and verification surfaces, plus the shared shell and reusable controls.
- Visitor mode: **Operate**. Visitors are managing and finding their own collectibles; task clarity and speed outrank spectacle.
- Build path: code-first. This session follows the user-pinned references and implements directly in the existing application.

## Audience, job, action, proof, and constraints
- Audience: collectors maintaining a personal catalog of physical objects; administrators managing users.
- Job: browse, scan, search, add, edit, import, and locate owned items, while understanding collection size and value at a glance.
- Primary action: open an item and edit its record; secondary actions are search, add, import, and alphabetical jump.
- Proof: the visitor's real item photographs, names, categories, values, quantities, and collection statistics.
- Constraints: preserve all routes, data, D1 behavior, XLSX import, profile persistence, 90/10 collection layout, 128px item images, theme preference, semantics, keyboard access, and responsive behavior.

## Chosen direction and memorable moment
**Neon Archive / Collage Catalog.** The shared world translates the two binding references into a working museum-catalogue interface: dark mode is a textured cosmic-purple field carrying acid-yellow catalogue placards, hot magenta and cyan accents, and compressed black rules; daytime mode is a turquoise architectural grid carrying lilac geometry and white, yellow, blue, and magenta editorial panels.

The memorable moment is the **catalogue placard**: every item name and key value is presented on a crisp color placard with a hard black frame and compact technical caption, so the collection feels like an assembled exhibition wall rather than a generic inventory list.

## Direction contract

**THESIS:** RetroVault is a catalog you inhabit, not a table you administer: the collection leads as a wall of labeled objects, while familiar navigation and controls remain instantly legible.

**OWN-WORLD:** In dark mode, a near-black purple grain supports fluorescent-yellow editorial placards, cyan/magenta utility chips, lilac secondary panels, black rules, and oversized condensed headlines. In daytime mode, a turquoise square grid supports lilac fields and white/yellow/blue/magenta collage placards with black typography. Both modes use hard rectangular geometry, visible registration rules, compact uppercase captions, condensed display headlines, and tactile offset shadows; gradients, glass, soft radius, and generic SaaS surfaces are excluded.

**STORY:** The visitor understands immediately that this is their own catalog, sees real objects and collection value, can jump by letter or search, and confidently saves or imports changes. Each route uses the same placards and technical-label grammar while remaining a conventional, usable web application.

**FIRST VIEWPORT:** A high-contrast masthead carries the RETROVAULT wordmark, primary navigation, theme control, and profile. The collection route places a compact overview heading and action row above a 90/10 split: the broad left area contains dense item rows/grids with prominent 128px images, color placards, names, category/value/quantity metadata, and edit/favorite actions; the narrow right rail is the A–Z index. The account, users, and authentication routes reuse the same header, rules, placard blocks, and footer rhythm at appropriate density.

**FORM:** Chosen from the user-pinned direction; seed: none (pinned). Pin quote: “Completely replace the current theme from scratch using the supplied dark-mode and daytime reference images”; dark mode must follow “deep purple/black grain, neon-yellow editorial panels, magenta/cyan accents, bold condensed display type,” while daytime mode must follow “turquoise/cyan ground, lilac geometry, white/yellow/blue/magenta panels, grid lines, bold grotesk type.”

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved decisions
- None. The supplied references, route inventory, existing product truth, and autonomous-execution instruction determine the visual direction and scope.
