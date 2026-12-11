# Phase 02.2 — Routing and Navigation Contract

Router: React Router 7.18.7 `createBrowserRouter` (data router), one layout route (`AppShell`). Source: `client/src/app/router.tsx`, `client/src/app/routing/routes.ts`, `client/src/app/routing/navigation.ts`.

## 1. Route registry

| Path | Component | Title | Description |
|---|---|---|---|
| `/` | `HomePage` | `Zero-To` | first sentence of the original About copy |
| `/work` | `WorkArchivePage` | `Work — Zero-To` | "Campaigns by Zero To: IDEA ESTATE, Aghnam Aldera, efreshha w farfeshha, monstel." (built from retained names) |
| `/work/royal-tower` | `ProjectPage` | `IDEA ESTATE — Work — Zero-To` | project's retained description |
| `/work/aghnam-aldera` | `ProjectPage` | `Aghnam Aldera — Work — Zero-To` | 〃 |
| `/work/efreshha-w-farfeshha` | `ProjectPage` | `efreshha w farfeshha — Work — Zero-To` | 〃 |
| `/work/monstel` | `ProjectPage` | `monstel — Work — Zero-To` | 〃 |
| `/work/<unknown>` | `NotFoundPage` (rendered by `ProjectPage`) | `Page not found — Zero-To` | — |
| `*` | `NotFoundPage` | `Page not found — Zero-To` | "The requested page does not exist." |
| `/__design-system` | specimen, **development builds only** (`import.meta.env.DEV`); in production it falls through to `*` | — | — |

Titles and `<meta name="description">` are set per route by `useDocumentMeta`. There is no `/pricing`: it resolves to Not found (e2e verified).

## 2. Section anchors (homepage)

`#home`, `#work`, `#about`, `#philosophy` (inside About), `#services`, `#contact`. They are defined once in `sections` and linked as `/#id` via `sectionHref()`, so they work from any route.

## 3. Project slug mapping

| Slug (stable URL) | id | Display name (original) | Note |
|---|---|---|---|
| `royal-tower` | `idea-estate` | IDEA ESTATE | Slug uses the campaign name; the display name stays as originally written. Canonical name unconfirmed. |
| `aghnam-aldera` | `aghnam-aldera` | Aghnam Aldera | Spelling dispute (Aldera / Al-Deira) recorded, not resolved |
| `efreshha-w-farfeshha` | `efreshha` | efreshha w farfeshha | Variant "Efreshhaa w Farfeshhaa" recorded |
| `monstel` | `monstel` | monstel | Client "Monstel Oil" per original copy |

Slugs are the approved Phase 02.2 paths and must not change once published without redirects.

## 4. Navigation

Labels, in order: **HOME** (`/`), **WORK** (`/work`), **SERVICES** (`/#services`), **ABOUT** (`/#about`), **CONTACT** (`/#contact`).
- Desktop (≥ 768 px): an inline `nav[aria-label="Main navigation"]` in the header. `aria-current="page"` marks HOME on `/` and WORK on `/work` and `/work/*`.
- Mobile (< 768 px): a "Menu +" button (`aria-expanded`, `aria-controls="site-menu"`, `aria-haspopup="dialog"`) opens a fullscreen modal dialog with the same five links, plus a "Close menu" button.

## 5. History behaviour

Client-side links push history entries. Back and Forward restore the previous route and its content. Reload of any route renders the same route. All of these are verified by e2e ("client-side navigation, back and forward, and reload").

## 6. Scroll restoration (basic)

`<ScrollRestoration getKey={scrollKey}>`:
- Router-created entries are keyed by `location.key`: Back to `/work` after a project restores the exact previous position (e2e: same `scrollY`).
- New routes start at the top. Hash links scroll to their section.
- **Fix found during this phase:** React Router gives the document's first entry the key `"default"` whatever its URL. Keying by that alone made a fresh load of `/#services` restore a stale position saved for `/` (observed: y = 4223 instead of the section). A first-visit entry now gets a per-load key that includes its URL. Only a reload or a back/forward document load (`PerformanceNavigationTiming.type`) reuses the saved position for its URL. Address-bar hash changes (also key `"default"`) are told apart by URL. Verified by "hash deep links scroll to their section on first load" for all six anchors.

## 7. Focus management

On every client-side navigation (never on first load), `RouteFocus`:
- moves focus to the `#hash` target, otherwise to the page `<h1>`, otherwise to `<main>`, using `preventScroll` so it never fights scroll restoration;
- announces the new document title in a polite live region when the path changes.

E2e checks: the h1 is focused after navigating to `/work`; the section is focused after cross-route section links; the announcer text equals the new title.

## 8. Not-found handling

The URL is kept as typed (no redirect). The page renders inside the shell with h1 "Page not found" and links to the homepage and the work archive. The static host cannot return an HTTP 404 status for SPA routes; this is documented in the component. `RouteError` handles only unexpected render errors.

## 9. Hosting rewrite requirement (future deployment)

Deep links work locally because `vite preview` serves `index.html` for unknown paths. **The client has no hosting rewrite configuration today** (no `client/vercel.json`). Before any deployment of this shell, the host must rewrite every non-asset path to `/index.html` (for example a Vercel `rewrites` rule). Otherwise `/work` and `/work/:slug` return 404 on direct load or refresh. Creating hosting configuration is a deployment decision, outside Phase 02.2 (no Vercel changes were allowed), and is listed in REMAINING-RISKS-AND-DEFERRED-WORK.md.

## 10. Deferred cinematic navigation

Not implemented: page transitions, scene-to-scene camera moves, the intro, a cinematic menu, transition interruption, the hold interactions (Hold to Create persists; Hold to Decode and Hold to Transform are temporary and restored on release). The router does not block any of these: transitions can later be layered on navigation without changing the route registry.
