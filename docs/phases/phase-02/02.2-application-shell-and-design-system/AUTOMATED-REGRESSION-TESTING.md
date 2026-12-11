# Phase 02.2 — Automated Regression Testing

> **FRONTEND MOCKED CONTRACT TESTS — NOT LIVE BACKEND VERIFICATION.** The contact tests intercept the Contact API inside the browser and never reach the production backend.

## 1. Exact commands (final run, 2026-12-12)

| Command | Result |
|---|---|
| `npm ci` (in place) | exit 0; lockfile unchanged (`sha256sum -c` OK) |
| `npm ls` | exit 0 |
| `npm audit` | found 0 vulnerabilities |
| `npm run lint` | exit 0 (0 errors, 0 warnings) |
| `npm run typecheck` | exit 0 |
| `npm run test` | **80 passed** (4 files) |
| `npm run build` | exit 0 |
| `npm run check` (lint + typecheck + test + build) | exit 0 |
| `npm run analyze:bundle` | exit 0 |
| `npm run test:e2e` | **75 passed, 15 skipped, 0 failed** (Chromium desktop + mobile) |
| `npx playwright test --repeat-each=2` (stability, before the last two tests were added) | 148 passed, 28 skipped, 0 flaky |

## 2. Existing tests preserved

| Before (02.1) | Now | Change |
|---|---|---|
| `tests/unit/foundation-dependencies.test.ts` (8) | unchanged | — |
| `tests/unit/campaign-data.test.ts` (6) | `tests/unit/content-contracts.test.ts` (15) | renamed (git mv). All 6 original assertions kept (original names and order, unique URL-safe ids, non-empty fields, bundled WebP thumbnails, "campaign artwork" alt, no unsupported claims), adapted to the typed model and extended |
| `tests/e2e/contact.spec.js` (6 × 2 projects) | unchanged | still passes against the new `ContactSection` |
| `tests/e2e/baseline.spec.js` (11 × 2) | `tests/e2e/home.spec.js` (10 × 2) | renamed (git mv). Every behavioural contract kept: original logo and title, section order and headings, Philosophy wording, four campaigns with lazy images, six services and disclosure, on-demand showreel with Escape, contact fields only, Pricing absent (page and assets), no overflow, reduced motion. Selectors changed from the old IDs and labels to the new semantic ones (`#work article`, "Play showreel", `View project: …`). The old "studio" and navigation-label checks moved to `shell.spec.js` and `routing.spec.js`. |
| `tests/e2e/fixtures.js` network guard | kept | one change: aborted **image/media** requests (`net::ERR_ABORTED`) are tolerated, because the browser cancels in-flight artwork when a client-side navigation leaves the page. Every other local failure still fails the test |

## 3. New tests

**Unit (Vitest, Node environment):**
- `content-contracts.test.ts`: four projects with approved slugs; slug and position helpers; next-project wrap; originals exist in `public/`; naming variants recorded; nothing `approvedForPublicV3`; six services with mismatch flags; original philosophy and About; only the verified social links; no Pricing, prices, metrics, e-mail or phone; no Pricing module or asset reference anywhere in `src/` (Vite `import.meta.glob`).
- `routes.test.ts`: exact public paths; React Router's `matchRoutes` maps every path and sends unknown paths (`/pricing`, `/work/a/b`, `/__design-system`) to `*`; anchors; titles and descriptions; navigation labels and targets.
- `design-tokens.test.ts`: parses the real `tokens.css` (`?raw`; `vitest.config.js` enables CSS only for that file). Checks the exact six primitives; 21 semantic tokens per theme; 15 contrast pairs × 3 themes; typography roles and their spec maxima; no web fonts; spacing, layout, z-order and motion tokens.

**Browser (Playwright):**
- `routing.spec.js` (9): deep links and titles for all 6 public routes; archive content; project pages (artwork, srcset, return link, next project, no hold affordance); not-found for 4 unknown paths without redirect; client-side navigation, back, forward, reload; cross-route section links with focus; hash deep links on first load; archive scroll restoration; specimen absent in production.
- `shell.spec.js` (12 definitions, 20 tests in the desktop project): shell persistence; landmarks and skip link on 4 routes; empty scene host, z-order, no pointer interception, 0 canvas, 0 WebGL contexts; desktop `aria-current`; mobile menu (dialog semantics, focus, inert, scroll lock, Escape, close button, close on navigation); visible focus; a responsive sweep at 9 viewports × 4 routes; initial requests (1 JS, 1 CSS, no video, no full-size artwork); footer social links; 200 % text size at 2 viewports × 4 routes.

## 4. Failures found and corrected during this phase

| Failure | Cause | Correction |
|---|---|---|
| "WORK" not `aria-current` on `/work/:slug` | `NavLink end` on every item | `end` only for HOME |
| Hash deep link landed at y = 4223 | first-load history key `"default"` restored a stale position saved for `/` | scroll key by navigation type and URL (ROUTING-AND-NAVIGATION-CONTRACT.md §6) |
| Address-bar hash change did not scroll | the same `"default"` key collision | URL included in the key |
| Duration token `"240ms"` read as `".24s"` | production minifier normalises the value | test compares milliseconds |
| `getByRole("button", { name: "Menu" })` matched "Close menu" | substring match | `exact: true` |
| Footer `rel` check | `noreferrer` already implies `noopener` (HTML spec) | accept either |
| Aborted artwork request failed the guard (mobile, high DPR) | navigation cancels the in-flight `srcset` original | tolerate `ERR_ABORTED` for image and media only |
| 9 px horizontal overflow at 200 % text | hero word could not wrap | `overflow-wrap: anywhere` on headings; wrapping pills |
| Lint: rules-of-hooks on helper `useNavigation` | the helper name looked like a hook | renamed `openNavigationItem` |
| Unit: `node:fs` types unavailable | no `@types/node` in the project | Vite `import.meta.glob` instead of Node file APIs |

## 5. Skipped tests and reasons (15)

| Test | Skipped in | Reason |
|---|---|---|
| mobile menu × 3 | desktop | the menu button exists only below 768 px |
| desktop navigation `aria-current` | mobile | inline navigation is shown only at ≥ 768 px |
| sticky stacking under reduced motion | mobile | sticky stacking applies only at ≥ 840×680 |
| responsive sweep × 9 | mobile | the sweep sets its own viewport sizes; run once, in the desktop project |
| 200 % text size | mobile | runs once at 390 and 1280 widths in the desktop project |

## 6. Browser environments

Playwright 1.66.0 Chromium: "Desktop Chrome" (1280×720) and "Pixel 7" (412×839, DPR 2.625, touch, mobile UA). This is emulation only: no Safari or WebKit, no Firefox, no real devices.

## 7. Contact API interception

`fixtures.js` aborts every request to a non-local origin and fails the test if any was attempted. Contact tests install `page.route` for `https://zero-to.vercel.app/Api/v1/sendMessage` and fulfil it locally (success, 500, non-success 200, network abort, delayed response). No mock logic exists in application code. Result: 0 external requests across all 75 tests.

## 8. Artefacts

Playwright traces and screenshots are kept only on failure, in `client/test-results/` and `client/playwright-report/` (git-ignored). No traces or videos are committed.
