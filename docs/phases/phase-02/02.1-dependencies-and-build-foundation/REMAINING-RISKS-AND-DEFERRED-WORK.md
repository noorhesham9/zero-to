# Phase 02.1 — Remaining risks and deferred work

This phase does **not** fix any of the issues below. They carry forward.

## 1. Carried over from Phase 01 / 02.0 (unchanged)

| # | Risk | Status |
|---|---|---|
| R1 | Production Contact API returns HTTP 500 (Phase 01 evidence) | Not investigated or fixed. Backend frozen. Only frontend behaviour is tested, with mocks. |
| R2 | MongoDB and email delivery of the backend | Not verified |
| R3 | Deployment isolation of the three Vercel projects | Not verified; no Vercel operations |
| R4 | Campaign sources, client permissions and case-study evidence | Owner input required |
| R5 | Team photos and identities | Owner input required |
| R6 | Asset licensing and provenance for all retained `client/public` images, video and logos | Not recorded yet; required before any asset ships in V3 |
| R7 | Real-device, Safari/WebKit and Firefox behaviour | Not tested (Chromium desktop and Chromium mobile-viewport emulation only) |
| R8 | 3D and animation performance, WebGL support and fallbacks | Not measured: no 3D exists yet |

## 2. New in Phase 02.1

| # | Risk | Impact | Recommended action |
|---|---|---|---|
| N1 | `three-mesh-bvh@0.7.8` is deprecated ("three.js version incompatibility; use v0.8.0"). Drei 9.122.0 requires `^0.7.8`. | Only Drei's BVH helpers | Do not use `Bvh`/BVH raycasting until verified in a browser (02.3+). Do not override. |
| N2 | `stats-gl@2.4.2` (via Drei) bundles its own `three@0.170.0` | Two three.js copies would load if `StatsGl` were imported | Do not use Drei's `StatsGl`; use another debug tool if needed |
| N3 | R3F 8 / Drei 9 are the final React 18 lines and no longer receive feature releases | Future three.js releases may drift from them | Keep three pinned at 0.173.0. Plan a React 19 / R3F 9 migration only with owner approval. |
| N4 | ESLint 9.17.0 → `@eslint/plugin-kit` 0.2.8: 2 **low** advisories (ReDoS), dev only | Linting of local files only | Update ESLint within 9.x in 02.2 |
| N5 | TypeScript files are type-checked, not linted (no `typescript-eslint`) | Style rules do not apply to `.ts` | Decide on `typescript-eslint` when real TS modules arrive (02.2) |
| N6 | GSAP is under the Webflow "no charge" Standard licence, not an OSI licence; Webflow may change it | Licence dependency on a vendor | **Owner to confirm** acceptance of the GSAP Standard licence before launch |
| N7 | Pre-existing preview servers on ports 4173 and 5173 lock `esbuild.exe` | In-place `npm ci` fails with EPERM while they run | Owner: close them before the next clean reinstall |
| N8 | Playwright Chromium (≈ 440 MiB downloaded, incl. headless shell) lives in the user cache, outside backups | Must be reinstalled on another machine (`npx playwright install chromium`) | Document in onboarding |
| N9 | Runtime cinematic packages are installed but unused | No bundle impact today, verified by `analyze:bundle` | Keep `analyze:bundle` as a gate in every phase |
| N10 | Browser smoke tests describe the **temporary** Phase 02.0 baseline | They will need updating as the V3 shell replaces it (02.2+) | Update them with each phase; do not delete the contact mocks or the network guard |

## 3. Deferred (not authorized in 02.1)

- Application shell, routes, design tokens, canvas, engines, stores, hold interactions, audio.
- Real contact backend work and the optional project-budget field (Phase 09).
- Lighthouse CI, visual regression, WebKit/Firefox projects, real-device testing.
