# Phase 02.4 — Legacy, Backend Protection and Remaining Risks

## 1. Protection

| Item | Initial (09:23) | Before commit | After commit |
|---|---|---|---|
| Legacy `C:\workspace\old zeroto` | HEAD 75a0118 on `old-zeroto`; tracked `307b3d19…`, content `d934005d…`, listing `a3993abf…`; identical to Phase 02.3 | identical | reported in the final chat report |
| Backend `Server/` | index `a7e57780…`, content `6a9a875f…`, 0 changes | identical | 〃 |
| Master Specification | `093d1c73…7d61` | identical | 〃 |
| Accepted documentation | 74 hashes | unchanged except the roadmap (authorized update) | 〃 |

Only read-only `git`/`find` commands touched the legacy workspace. The backend was never started; no contact request or e-mail was sent (all contact tests intercepted; the network guard recorded 0 external requests). No GitHub push (remote `main` 518bc68), no Vercel CLI/MCP use, no hosting/DNS/env change, no preview or deployment, no new branch, no extra worktree, no history rewrite. The diagnostics build (`dist-diagnostics/`) was never deployed. Hardware tests used temporary browser profiles; the owner's Chrome profile was not used or changed.

## 2. Remaining risks from earlier phases (unchanged, still open)

| Risk | Status |
|---|---|
| Production Contact API HTTP 500 (historical GET observation; POST/storage/e-mail unverified), MongoDB and e-mail delivery, B1–B9 | deferred |
| Deployment isolation (R01): pushing `main` may deploy | deferred; no push |
| Missing hosting SPA rewrite (R1), not-found HTTP 200 (R2) | deferred |
| Campaign source materials, team photography, creative asset licensing (R16) | owner input |
| Final typography | Phase 03 |
| Safe areas on real devices, Safari and Firefox, screen readers | not verified |
| Real-device GPU performance, Lighthouse and Web Vitals | not verified |
| GPU memory in bytes, long sessions | not verified |

## 3. New risks and limitations found in Phase 02.4

| # | Finding | Impact | Mitigation / owner |
|---|---|---|---|
| M1 | Hardware verification covers one desktop GPU (GTX 1650 SUPER, D3D11) and the renderer only; GSAP-driven 3D motion and composition were measured on SwiftShader | real-device motion performance unknown | Phase 12/13/14 device QA |
| M2 | Playwright cannot reproduce a hidden tab (pages stay `visible` even when minimized); real visibility was verified with an unmodified Chrome only for the renderer | hidden-tab hold/motion behaviour in real browsers verified by code path and synthetic tests, plus GSAP's rAF-based ticker | manual or device QA |
| M3 | CDP touch-sourced scroll gestures do not scroll in headless Chromium; touch scrolling was verified with raw touch drags | none for users | — |
| M4 | Circular composition masks are exact only for sphere-like silhouettes | the Living Zero needs another mask source | Phase 03 design decision (SDF/shape mask or a mask pass of the same renderer) |
| M5 | CSS `mask-image` verified in Chromium only | Safari/Firefox untested | cross-browser QA |
| M6 | Scrollbar dragging not testable headless (programmatic jumps used) | low | manual QA |
| M7 | Pen input not separately tested (same Pointer Events path) | low | device QA |
| M8 | Long tasks during scroll not profiled | unknown on low-end devices | Phase 13 |
| M9 | The first motion feature in production will add ≈ 30 kB (GSAP core) and ≈ 18 kB (ScrollTrigger) gzip as lazy chunks | budget planning | load behind lazy boundaries; measure per feature |
| M10 | ModalDialog now announces opening to interactions (`zt:modal-open`) | none; tiny initial cost | — |

## 4. Future phase responsibilities

| Phase | Responsibility |
|---|---|
| 02.5 | Asset Manager and adaptive Quality Engine (see the Phase 02.4 delivery report recommendation) |
| 02.6 | Phase 02 QA gate |
| 03 | artistic Hybrid Composition prototype with the real logo-derived sculpture and candidate typography; silhouette masks for non-spherical forms |
| 04 | Hero: Hold to Create on the real composition |
| 05 | the eight cinematic transition families on the technical transition contract |
| 06 / 07 | Hold to Decode / Hold to Transform with real content; final Transform timing |
| deployment | SPA rewrite, isolation, push (separately authorized) |
