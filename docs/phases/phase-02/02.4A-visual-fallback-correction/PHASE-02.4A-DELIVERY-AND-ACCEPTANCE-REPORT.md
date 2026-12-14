# Phase 02.4A — Delivery and Acceptance Report

**Phase:** 02.4A Targeted Visual Fallback Correction, a narrowly scoped correction to Phase 02.4.
**Status:** DELIVERED — AWAITING OWNER ACCEPTANCE. Not accepted by this report.
**Starting HEAD:** `72f59ee816571edd83c5fca665d7dcedfb17351e` (Phase 02.4 delivery).
**Delivered commit:** recorded in the final external checkpoint (`state/DELIVERED-HEAD.txt`), to avoid a self-referential hash in this file.

## 1. Summary

The defect is fixed at its root.
- **Cause:** Chromium paints a WebGL canvas whose context is lost as opaque white as soon as anything repaints it. Phase 02.3/02.4 kept the lost shared canvas visible during `context-lost`. The Composition lab repainted it, which put a full-viewport white surface behind the transparent composition section (#F5F4F0 text on #FFFFFF, ≈ 1.1:1).
- **Fix:** the canvas is shown only while the renderer is live. Scene windows are transparent only while the scene is live; in every other state they paint their own theme background.

Results:
- Measured contrast in every drivable renderer state: headline 18.08:1, label 16.91:1, buttons 18.08:1, slider 11.43:1, focus ring 16.91:1.
- 0 white frames during actual loss and restoration, also on the hardware GPU.
- The new regression tests fail on the 02.4 code (white share 1.0) and pass on the correction.

Reports:
- [Root cause](PHASE-02.4A-ROOT-CAUSE-REPORT.md)
- [Correction](VISUAL-FALLBACK-CORRECTION.md)
- [Contrast and context loss](CONTRAST-AND-CONTEXT-LOSS-VERIFICATION.md)
- [Regression and hardware tests](REGRESSION-AND-HARDWARE-TEST-REPORT.md)

## 2. Changed files

| Area | Files |
|---|---|
| Source (3) | `client/src/experience/rendering/rendererState.ts`, `client/src/app/shell/SceneHost.tsx`, `client/src/styles/shell.css` |
| Tests | `tests/e2e/motion/contrastHelpers.js` (new), `tests/e2e/motion/fallback.spec.js` (new), `tests/e2e/hardware/hardware-composition.smoke.js` (new), `tests/unit/renderer-state.test.ts` (+3), `playwright.config.js` (2 test matchers) |
| Docs | this folder (5 reports + `evidence/`), roadmap status line |

Not changed:
- Phase 00 Master Specification (SHA-256 `093d1c73…7d61`);
- the 24 Phase 02.4 reports and their evidence, including the defective screenshot 16, which is kept as historical evidence;
- `Server/`, `old-zeroto`, dependencies and lockfile.

## 3. Corrected screenshots (`evidence/`)

TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

| # | Required | File |
|---|---|---|
| 1 | Normal Hybrid Composition | `a1-normal-hybrid-composition.jpg` |
| 2 | WebGL initialization failure | `a2-webgl-initialization-failure.jpg` |
| 3 | Actual context-loss fallback | `a3-context-loss-fallback.jpg` (compare with `../02.4-motion-and-interaction-foundation/evidence/16-context-loss-composition-dom-only.jpg`) |
| 4 | Context restoration | `a4-context-restored.jpg` |
| 5 | Reduced-motion fallback | `a5-reduced-motion-fallback.jpg` |
| 6 | Hardware composition verification | `a6a`–`a6e-hardware-*.jpg` (forward end, sphere behind "IN FRONT", sphere in front of "BEHIND", context-loss fallback, restored) |

Measurements are in `fallback-*.json`, `hardware-composition-smoke.json` and `root-cause-browser-behaviour.jsonl`.

## 4. Bundle

| Measure | Accepted baseline | Phase 02.4 | Phase 02.4A |
|---|---|---|---|
| Initial JS gzip-9 | 88.03 kB | 88.09 kB | 88.12 kB |
| Initial CSS gzip-9 | 5.53 kB | 5.53 kB | 5.57 kB |
| **Initial JS + CSS** | **93.56 kB** | 93.62 kB | **93.69 kB (+0.14%)** |
| Renderer chunk (lazy) | 162.41 kB | 162.98 kB | 162.98 kB |

- The correction adds about 0.07 kB (one pure function, one attribute and four CSS rules).
- `bundle-baseline.json` was **not changed**. No rebase is proposed; the growth is far below the 5% review threshold.
- The production build contains no GSAP and no diagnostics; three.js has one runtime copy.

## 5. Backups

| Checkpoint | Location | Verification |
|---|---|---|
| Pre-phase | `C:\workspace\zero-to-backups\phase-02.4A\20261214-150722\` | Bundle SHA-256 `d8949e37…20973fd` (the same refs as the 02.4-final checkpoint), plus a copy of `docs.rar`. Restored to `72f59ee` in an independent clone; 42 commits; fsck OK; spec blob `093d1c73…`. |
| Final | recorded in the checkpoint's own `state/` folder | Created after the commit, restore-verified outside the repository |

The Phase 02.4 pre-phase and final checkpoints are kept unchanged.

## 6. Phase 02.4A acceptance checklist

| # | Requirement | Result | Evidence |
|---|---|---|---|
| 1 | Evidence 15 and 16 inspected and compared | PASS | Root-cause report §1 |
| 2 | Actual cause identified and verified, not assumed | PASS | Root-cause §2–3; probes 1–7 |
| 3 | Candidate causes (tokens, window, layers, theme, canvas) each checked | PASS | Root-cause §2 |
| 4 | Browser behaviour reproduced outside the app (software and hardware) | PASS | `root-cause-browser-behaviour.jsonl` |
| 5 | Readable composition: renderer dormant | PASS | Public site unchanged (no scene windows); unit test |
| 6 | Renderer loading | PASS | `fallback-loading.json` |
| 7 | Renderer ready | PASS | `fallback-hybrid.json` |
| 8 | WebGL unavailable | PASS | `fallback-unavailable.json` |
| 9 | Renderer initialization failure | PASS | `fallback-initFailure.json`, a2 |
| 10 | Renderer chunk failure | PASS | `fallback-chunkFailure.json` |
| 11 | Actual context loss | PASS | `fallback-contextLost.json`, a3 |
| 12 | Context restoration pending | PASS | Loss and timeout tests (status `context-lost`) |
| 13 | Restoration timeout | PASS | `fallback-restoreTimeout.json` |
| 14 | Permanent DOM-only fallback | PASS | Same test (status `failed`, no canvas) |
| 15 | Reduced motion | PASS | `fallback-reducedMotion.json`, a5 |
| 16 | Navigation during rendering failure | PASS | `fallback-navigationWhileLost.json` |
| 17 | Renderer initializing | PARTIAL | Unit test and CSS rule only; the state is synchronous and cannot be held open in a browser |
| 18 | Masks disabled when WebGL is unavailable or suspended | PASS | `mask-image: none` asserted |
| 19 | Headline ≥ 3:1 (large text) | PASS | 18.08:1 |
| 20 | Ordinary text ≥ 4.5:1 | PASS | 16.91–18.08:1 |
| 21 | Controls readable and usable; non-text ≥ 3:1 | PASS | Buttons 18.08, slider 11.43 |
| 22 | Keyboard focus visible ≥ 3:1 | PASS | 16.91:1, about 558 ring pixels |
| 23 | Decorative layers non-interactive | PASS | Unchanged 02.4 tests (pointer-events, aria-hidden) pass in the full suite |
| 24 | No white flash during loss | PASS | Screencast: 0 white frames (SwiftShader 4 frames, hardware 5) |
| 25 | No white flash during restoration | PASS | 0 white frames (2 and 3 frames) |
| 26 | Approved tokens; no global black; light themes preserved | PASS | `var(--color-bg)`; editorial window stays `#F5F4F0` in fallback |
| 27 | Scoped, reusable, suitable for production scenes | PASS | One state helper and attribute; rules apply only to opted-in scene windows |
| 28 | Regression tests verify actual appearance and fail on the old behaviour | PASS | 7 of 11 fail on 02.4 code |
| 29 | Hardware Hybrid Composition smoke test | PASS | GTX 1650 SUPER, ANGLE D3D11 |
| 30 | No additional renderer or context | PASS | ids 1/1/1, one creation |
| 31 | Accepted architecture preserved (renderer, Director, cancellation, ownership, MotionScope, scheduling, progress, ScrollTrigger, holds, composition) | PASS | No source changes there; full suite passes |
| 32 | ESLint, typecheck, unit, build, bundle analysis, check | PASS | All exit 0 |
| 33 | Full browser regression suite | PASS | 179 passed / 15 skipped / 0 failed |
| 34 | Critical fallback tests repeated ≥ 3 times | PASS | 102/102, 0 flaky |
| 35 | Baseline 93.56 kB preserved, no automatic rebase | PASS | 93.69 kB reported; baseline file unchanged |
| 36 | Five 02.4A reports; 02.4 reports preserved | PASS | This folder; no 02.4 file changed |
| 37 | Master Specification byte-for-byte | PASS | SHA-256 `093d1c73…` |
| 38 | `Server/` and `old-zeroto` unchanged | PASS | Fingerprints identical before and after (checkpoint `state/`) |
| 39 | No push, Vercel, deployment, branches or worktrees | PASS | refs and worktree list in the checkpoint |
| 40 | Verified pre-phase and final checkpoints | PASS / see checkpoint | Pre-phase verified; the final one is verified after commit and recorded externally |
| 41 | Other browsers (Safari, Firefox), real devices, other GPUs | NOT VERIFIED | Outside the available environment |

**Totals (counted from this table):** PASS 39 · PARTIAL 1 · FAIL 0 · NOT VERIFIED 1 · TOTAL 41. Item 40's final-checkpoint part is verified after this commit; its evidence is in the checkpoint's `state/restore-verification.txt`.

## 7. Corrected Phase 02.4 acceptance status (recorded separately; the 02.4 checklist is not edited)

- The Phase 02.4 checklist (98 PASS · 2 PARTIAL · 0 FAIL · 6 NOT VERIFIED) remains historical.
- Its fallback items were marked PASS on the basis of the mask and DOM checks. Those checks were insufficient: the actual context-loss composition was unreadable.
- With 02.4A:
  - the readable fallback during actual context loss is verified on screen pixels;
  - the hardware Hybrid Composition requirement is verified on one GPU.
- The owner's provisional acceptance of the Phase 02.4 systems is unaffected.
- Final acceptance of Phase 02.4 and of this correction is the owner's decision.

## 8. Remaining conditions

- All risks recorded for Phase 02.4 stay open: Contact API HTTP 500; deployment and SPA rewrite; asset gaps; typography; Safari/Firefox; real devices; GPU memory; long tasks.
- New with 02.4A:
  - one possible white frame between a GPU loss and its event (not observed);
  - the lost-canvas paint behaviour is verified in Chromium only;
  - contrast over a *live* scene remains an art-direction responsibility.

Phase 02.5 was not started. No Asset Manager, Quality Engine, Phase 03 work or Living Zero.
