# Phase 02.3 — Legacy, Backend Protection and Remaining Risks

## 1. Legacy fingerprint comparison (`C:\workspace\old zeroto`, branch `old-zeroto`)

| Item | Initial (08:15) | Before commit | After commit |
|---|---|---|---|
| HEAD / branch | 75a01185d89369e7a32775ce41647000bf38261e / old-zeroto | identical | recorded in the final report |
| status incl. ignored (dist, .vercel, node_modules) | listed in `state/legacy-initial.txt` | identical | 〃 |
| tracked tree hash | `307b3d19…` | identical | 〃 |
| tracked content hash | `d934005d…` | identical | 〃 |
| file listing (size, mtime) hash | `a3993abf…` | identical | 〃 |

`diff` of the full fingerprint files: identical. The initial fingerprint is also identical to the Phase 02.2 initial fingerprint. Only read-only `git` and `find` commands touched the legacy workspace; no install, build or process change there.

## 2. Backend fingerprint comparison (`Server/`)

Index hash `a7e57780909eb3d5…`, content hash `6a9a875f25702e47…`, 0 working-tree changes: identical before and after. `git diff 2ac9607 -- Server` is empty. The backend was not started; no contact request or e-mail was sent (all contact tests are intercepted).

## 3. Operations not performed

No GitHub push (remote `main` stays 518bc68; local commits only). No Vercel CLI/MCP use, no project, domain, DNS, integration, environment-variable or hosting change, no preview, no deployment. No new branch, no additional worktree, no history rewrite, no amend, no force operation. Phase 00 specification byte-identical (`093d1c73…`); the 71 other accepted documents unchanged (the roadmap was updated as authorized).

## 4. Remaining risks carried from earlier phases

| # | Risk | Status |
|---|---|---|
| R01 | deployment isolation: pushing `main` may deploy V3 to production (inaccessible Vercel team) | open, deferred |
| R02 | production Contact API returns HTTP 500 (root cause unconfirmed); MongoDB and e-mail delivery unverified; backend defects B1–B9 | open, deferred |
| R1 (02.2) | no SPA rewrite on the host: `/work` and `/work/:slug` would 404 on direct load once deployed | open, deferred |
| R2 (02.2) | not-found returns HTTP 200 from a static host | open |
| R3 (02.2) | local commits exist only locally and in external backups (now also in the 02.3 backups) | open (push needs authorization) |
| — | missing campaign source materials; no team photography; creative asset licensing (R16) | owner input |
| — | final typography not chosen; safe-area insets inert until `viewport-fit=cover` and iOS testing | deferred |
| — | Safari, Firefox, screen readers, real devices; Lighthouse and Web Vitals never measured | NOT VERIFIED |
| R5 (02.2) | pre-existing tool ref `refs/codex/turn-diffs/…` | unchanged |

## 5. New renderer-specific risks

| # | Risk | Impact | Mitigation / owner |
|---|---|---|---|
| N1 | All rendering was verified on SwiftShader (software). Hardware GPUs, mobile GPUs and drivers are untested. | unknown real performance and driver behaviour | real-device QA (Phase 12/14) |
| N2 | A browser with the WebGL 2 API but no usable GPU downloads the 162.41 kB gzip runtime once before failing. | wasted transfer on unsupported devices | Quality Engine (02.5) may add a cheap heuristic; no probing context was added |
| N3 | Single canvas behind the DOM: 3D cannot appear in front of DOM text without an additional technique. | limits some compositions in the spec (type layered in front of objects) | design with art direction (03/05) |
| N4 | Real context loss on mobile backgrounding / GPU reset not reproduced; only `WEBGL_lose_context`. | recovery under real conditions unverified | device QA |
| N5 | `failIfMajorPerformanceCaveat: false` lets software renderers run 3D. | slow experience on blocklisted GPUs | Quality Engine tiering |
| N6 | Initial bundle +1.94 kB (+2.12 %) for the shell-side renderer integration; baseline not rebased. | small | owner decision (proposed 93.56 kB) |
| N7 | Drei is installed but unused; adding helpers can pull stats-gl (second three copy) or three-mesh-bvh. | duplicate runtime / deprecated code | the bundle script fails on both |
| N8 | Diagnostic cameras are not responsive to portrait framing. | none in production (no scenes) | Camera Engine / art direction |
| N9 | GPU memory in bytes and long sessions were not measured; `renderer.info` counts objects only. | hidden leaks in real assets possible | Asset Manager (02.5), Phase 13 |
| N10 | The diagnostics build exposes `window.__ZERO_TO_RENDERING__` and fixtures. It must never be deployed. | debug surface if deployed | it is a separate `--mode diagnostics` output (`dist-diagnostics/`, git-ignored); production output is verified clean |

## 6. Creative asset gaps

No V3 3D asset exists: no Living Zero, no environment, no materials or lighting, no campaign worlds, no textures, no audio. The diagnostic fixtures are not assets.

## 7. Future phase responsibilities

| Phase | Responsibility |
|---|---|
| 02.4 | Motion Engine on the existing loop (no second loop), normalized progress, hold state machine with the three distinct contracts; tests for each |
| 02.5 | Asset Manager (loading with AbortSignal, reference-counted caches on top of `SharedResourceRegistry`), Quality Engine tiers, DPR policy, software-renderer policy |
| 02.6 | Phase 02 QA gate |
| 03+ | art direction, real scenes, foreground/background composition technique, responsive camera framing |
| deployment | SPA rewrite, 404 strategy, push (separately authorized) |
