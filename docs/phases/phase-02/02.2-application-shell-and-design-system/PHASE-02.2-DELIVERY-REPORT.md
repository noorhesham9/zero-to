# Phase 02.2 — Application Shell & Design System: Delivery Report

Status: **delivered, awaiting owner acceptance.** Do not treat this phase as accepted until the owner records acceptance.

## 1. Executive summary

ZERO-TO V3 now runs as a typed, route-based React application inside a persistent shell. It has six public routes (`/`, `/work` and four project pages), an in-shell not-found page, accessible desktop and mobile navigation, a token-based design system implementing the exact approved palette with tested contrast in three scoped themes, and typed content contracts carrying provenance for every retained string. Existing behaviour is preserved: contact form, lazy artwork, on-demand showreel and reduced motion. The scene layer is an empty, non-interactive mount point: there is no Canvas, no WebGL and no cinematic code, as the phase boundary requires. Initial JS+CSS is 91.62 kB gzip-9 (budget 250 kB). All automated checks pass: 80 unit and 75 browser tests, plus lint, typecheck, build, check and the bundle gate.

## 2. Actual completed scope

| Area | Delivered |
|---|---|
| 02.1 acceptance | `PHASE-02.1-OWNER-ACCEPTANCE.md` (totals 42/2/0/5 = 49 recounted); roadmap updated |
| 02.2A tooling | stale preview processes stopped by verified PID; in-place `npm ci`; ESLint 9.39.5; typescript-eslint 8.75.0 with negative control; audit 0 (commit `234297d`) |
| Architecture | `app/` (router, routing registry, shell), `components/` (accessibility, UI primitives), `content/` (typed contracts), `features/` (pages and sections), `styles/` (tokens and layers) |
| Shell and layers | persistent layout route; skip link; sticky header; empty fixed `#scene-host`; native top-layer dialogs |
| Routing | registry, slugs, titles and descriptions, focus and announcements, scroll restoration (with a fix for first-load keys), not-found |
| Navigation | HOME, WORK, SERVICES, ABOUT, CONTACT; `aria-current`; fullscreen mobile menu dialog |
| Design system | primitives, derived shades, semantic tokens, origin/editorial/cobalt themes, accent overrides, 11 fluid type roles, spacing, layout, z-index and motion tokens; pills, links, icon button, status, fields; dev-only specimen |
| Content | 4 projects, 6 services, agency copy; provenance and review flags; nothing fabricated; no Pricing |
| Tests | 3 new unit files and 2 new browser specs; 2 renamed specs with their assertions kept (commit `655c57a`) |
| Evidence | 17 screenshots (`evidence/`) |
| Documentation | 16 reports in this folder |

Commits on `main` (local only): `234297d` chore (tooling), `5f80f85` feat (shell, routing, tokens, content, bundle gate), `655c57a` test, plus the documentation commit that contains this report. Only the final HEAD was validated as a whole. The intermediate `5f80f85` was not type-checked on its own (its tests landed in `655c57a`).

## 3. Results

| Check | Result |
|---|---|
| `npm ci` (in place) / `npm ls` / `npm audit` | exit 0 / exit 0 / 0 vulnerabilities |
| `npm run lint` · `typecheck` · `test` · `build` · `check` | all exit 0; 80 unit tests passed |
| `npm run analyze:bundle` | exit 0; 91.62 kB JS+CSS gzip-9; no forbidden packages |
| `npm run test:e2e` | 75 passed, 15 skipped (viewport-specific), 0 failed; 0 external requests |
| Contrast | 48/48 token pairs pass |
| Responsive | 0 horizontal overflow at 9 viewports × 4 routes, and at 200 % text |
| Protection | legacy, backend, spec and 34 historical reports unchanged; no push, branch, worktree or Vercel operation |
| Acceptance checklist | PASS 103 · PARTIAL 1 · FAIL 0 · NOT VERIFIED 6 · TOTAL 110 |

Defects found and fixed during validation: scroll restoration on first-load hash links; WORK not marked current on project pages; overflow at 200 % text; a stale specimen layout gap. Details: AUTOMATED-REGRESSION-TESTING.md §4.

## 4. Known limitations

- **Bundle growth +72 %** (53.13 → 91.62 kB), almost all from React Router. The re-baseline needs owner acceptance.
- **No SPA rewrite for hosting.** Deep links would 404 on a real host until a rewrite is authorized (R1).
- Not-found returns HTTP 200 from a static host.
- Verification is Chromium emulation only: no Safari, Firefox, real devices or screen readers.
- Safe-area tokens are inert until `viewport-fit=cover` is adopted and checked on iOS.
- System fonts stand in for the candidate typefaces. The visuals are a foundation, not the final art direction.
- High-DPR phones load the full-size JPEG on project pages (intermediate derivatives missing).
- All content keeps `approvedForPublicV3: false`; naming and service questions are open.

## 5. Readiness recommendation

**READY WITH DOCUMENTED CONDITIONS** for owner review of Phase 02.2, and, once accepted, for authorization of Phase 02.3 (Shared Canvas & Scene Lifecycle). Conditions: PHASE-02.2-ACCEPTANCE-CHECKLIST.md, "Conditions for acceptance".

Phase 02.3 has **not** been started.

## 6. Post-commit verification

After the documentation commit: the working tree is clean apart from pre-existing ignored build and test output; `origin` is unchanged; legacy and backend fingerprints are unchanged. The final chat report records the documentation commit hash.
