# Phase 02.2 — Remaining Risks and Deferred Work

## 1. Infrastructure issues still open

| # | Issue | Impact | Owner of the fix |
|---|---|---|---|
| R1 | **No SPA rewrite for the client host.** There is no `client/vercel.json`, so `/work` and `/work/:slug` would return 404 on direct load or refresh once deployed. | blocks deploying this shell as is | deployment phase; needs owner authorization (Vercel changes are frozen) |
| R2 | The not-found page returns HTTP 200 from a static host (SPA limitation). | SEO and monitoring of broken links | hosting decision (edge function or prerendered 404) |
| R3 | `origin/main` is still `518bc68`; every local commit since Phase 02.0 exists only locally and in the external backups. | data loss if the machine fails before a push | owner (push requires separate authorization) |
| R4 | Phase 02.1 conditions still open: items 16 (R3F, Drei and GSAP runtime), 30 (interactive scripts), 37 (real devices, WebKit, Firefox, screen readers) and 41 (Lighthouse, real-device and 3D performance) NOT VERIFIED. Item 21 was closed by the owner's GSAP licence decision; items 20 (low advisories) and 25 (in-place `npm ci`) were resolved in 02.2A. | verification debt | 02.3 and later |
| R5 | A pre-existing tool ref `refs/codex/turn-diffs/…` exists in the repository (not created by this phase). | none functionally | owner may delete it |

## 2. Creative asset gaps

No V3 imagery, scene assets, intro, audio, typography files or motion design exists yet. The hero is a placeholder glow. Campaign case studies have one image each. Intermediate WebP sizes (1200 and 1600 px) of the campaign originals are missing: high-DPR phones load the full JPEG (up to 1.11 MB) on project pages. The 6.16 MB showreel has no poster or lighter encodings.

## 3. Content questions (owner input required)

Canonical campaign names and spellings; evidence for, or removal of, the flagged service wording; correct definitions for Creative, Media and Marketing; any further project facts; permission to present client artwork in the V3 case-study format; approval of copy for public V3. Details: CONTENT-CONTRACTS-AND-PROVENANCE.md §8.

## 4. Dependency risks

- React Router adds about 50 kB gzip stand-alone; the bundle re-baseline (53.13 → 91.62 kB) is pending owner acceptance.
- From 02.1 (unchanged, untested until scenes exist): the transitive stats-gl ships its own three.js copy; three-mesh-bvh 0.7.8 is deprecated. StatsGl and BVH helpers must not be used without verification. No forced dedupe was applied.
- typescript-eslint 8.75 supports TypeScript < 6.1; a TypeScript 6 upgrade later would need a matching typescript-eslint.

## 5. Runtime rendering limitations

The scene host is empty: no Canvas, no WebGL capability detection, no fallback logic, no context-loss handling, no performance tiers. Everything works as plain DOM. Native scrolling only. Hold interactions are not implemented. Their contracts stay distinct: Create persists after release; Decode and Transform are temporary and restored on release.

## 6. Browser and real-device limitations

Verification used Chromium emulation only ("Desktop Chrome" and "Pixel 7" profiles, plus custom viewports). **Not verified:** Safari/WebKit (including iOS Safari and its dynamic toolbar), Firefox, real Android or iOS devices, screen readers, Windows high-contrast or forced-colours mode, and touch gestures beyond emulated taps. `viewport-fit=cover` is not enabled, so the safe-area tokens are inert. Enabling it needs horizontal inset padding and real iOS testing.

## 7. Future phase responsibilities

| Phase | Responsibility |
|---|---|
| 02.3 | one persistent Canvas in `#scene-host`; scene registration and lifecycle; WebGL failure → DOM fallback; context loss; renderer-level dependency validation (three copies, BVH) |
| 02.4 / 05 | hybrid cinematic scrolling built on native scroll; transitions; scroll restoration with scenes |
| 03 | final typefaces, licences, self-hosted loading, final scale; art direction; theme per scene |
| later | hold interactions (with their three distinct contracts); intro; audio; per-project scenes; asset pipeline (responsive derivatives, video encodings); deployment with SPA rewrite |
| any deployment | `vercel.json` (or equivalent) rewrites, 404 strategy, push of local history (separately authorized) |
