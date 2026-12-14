# Phase 02.4 — Automated Regression and Integration Tests

> **FRONTEND MOCKED CONTRACT TESTS — NOT LIVE BACKEND VERIFICATION.** Contact tests intercept the Contact API in the browser; the network guard aborts every non-local request and failed 0 of all runs.

## 1. Final commands (2026-12-14)

| Command | Result |
|---|---|
| `npm ci` (in place) | exit 0; lockfile unchanged (`sha256sum -c` OK) |
| `npm ls` / `npm audit` | exit 0 / 0 vulnerabilities |
| `npm run lint` · `typecheck` · `build` · `check` | exit 0 |
| `npm run test` | **233 passed** (11 files) |
| `npm run analyze:bundle` | exit 0: 93.62 kB (+0.07 % vs 93.56 kB) |
| `npx playwright test` | **168 passed, 15 skipped, 0 failed** (8 projects; 7 additional opt-in evidence captures also passed when `ZT_EVIDENCE_DIR` was set) |
| motion suites `--repeat-each=3` (motion-desktop, motion-mobile, StrictMode dev) | earlier run: 168/168; second run: 169 passed, **2 failed** (1 real defect: orphaned clock subscription; 1 test race) → fixed → **final run 171/171, 0 flaky** |
| hardware GPU smoke (`ZT_HARDWARE_GPU=1`) + unmodified-Chrome tab switch × 3 | passed |

## 2. Existing tests preserved

All 132 Phase 02.3 unit tests and all 112 Phase 02.3 browser tests pass unchanged (the Director, context-loss, GPU-disposal and persistence suites included). Changes to existing test infrastructure: `playwright.config.js` adds projects (`motion-desktop`, `motion-mobile`, opt-in `hardware-gpu-chrome`), extends the StrictMode and evidence projects to `tests/e2e/motion/`, and excludes `hardware/` and `motion/` from the public-site projects. No assertion was removed or weakened.

## 3. New tests

**Unit (101 new):**

| File | Tests | Covers |
|---|---|---|
| `motion-foundation.test.ts` | 14 | progress bounds/NaN/Infinity, direction, backward-seek equivalence, suspend/resume, cleanup; ownership grant/deny/preempt/transfer/release, independence; scheduler DOM-only frames, single ticker listener, detach when idle, render requests only with a usable renderer, no re-entrant subscriber on a synchronous wake tick (regression), error isolation; bounded events; input ownership |
| `hold-machine.test.ts` | 75 | policies; per mode: immediate feedback, milestones, constant-speed restoration, re-press resume, repeat/multi-input rejection, step clamp, 10 cancel reasons, boundary before/at/after, disable, reduced-motion change, dispose, rapid cycles; create persistence and reset; decode/transform temporary completion, interruptions, alternatives, new completion per cycle |
| `motion-gsap-and-composition.test.ts` | 12 | real GSAP: seek determinism, completion/kill outcomes, release on completion, guards, kill vs dispose, claims; transition driver phases and abort; Director transitions (out→commit→in, latest wins, error → cut, context loss aborts); composition math round-trips and determinism; composition controller modes, masks, disposal |

**Browser (56 new):**

| Project | Spec | Tests |
|---|---|---|
| motion-desktop | `unified.spec.js` | 7 (DOM-only no canvas, WebGL unavailable, controls + seek determinism with framebuffer checks, demand renderer idle after motion, context loss during motion, route-exit cleanup, Flip) |
| motion-desktop | `composition.spec.js` | 16 (interleaving pixels, synchronization, semantics/inertness, 9 viewports incl. 200 % text, DOM-only fallback, context loss, reduced motion, 20 reversals) |
| motion-desktop | `hold.spec.js` | 14 (real-timing semantics per mode, early release, keyboard + auto-repeat, release outside, re-press, alternatives; matrix: blur/hidden, modal/disable/scene replacement, context loss charging/restoring, lost capture, pointer+keyboard, navigation at completion, reduced-motion change, rapid presses) |
| motion-desktop | `scroll.spec.js` | 7 |
| motion-desktop | `transitions.spec.js` | 6 (transitions ×4 incl. 30 replacements; ownership ×2) |
| motion-desktop | `stress.spec.js` | 1 (30 start/cancel, 30 scene replacements with motion, 60 holds, 20 re-press cycles) |
| motion-mobile (Pixel 7) | `mobile.spec.js` | 3 (touch holds + multi-touch, touchcancel, touch scroll + menu) |
| rendering-strict-mode-dev | `motion/strict-mode.spec.js` | 1 |
| opt-in | `hardware/hardware-gpu.smoke.js`, `hardware/tab-switch-check.mjs`, `motion/evidence.recording.js` | hardware and evidence only |

Totals: 79 public-site + 33 renderer + 56 motion = **168**.

## 4. Real versus mocked

Real: GSAP runtime and ScrollTrigger on native scroll, WebGL rendering (SwiftShader headless; NVIDIA in the hardware test), compositor screenshots, framebuffer reads, `WEBGL_lose_context`, Pointer Events from Playwright mouse and CDP touch, StrictMode in the dev server. Synthetic and labelled: `visibilityState` overrides and `blur` events in headless, synthetic auto-repeat keydown, `releasePointerCapture` to force lost capture, injected null WebGL context, fixture gates, the `?holdMs=` timing override for the cancellation matrix and stress.

## 5. Failures found and fixed during the phase

| Failure | Cause | Fix |
|---|---|---|
| decorative back layer never rendered (and a vacuous "orange = 0" check) | portal target looked up during render, before `#scene-host` was committed | layer created in the effect; test now proves occlusion by toggling the canvas |
| back layer below the sphere path | grid centring does not centre overflowing text | centred on the headline midline by transform |
| 59 owned timelines after 30 transitions | completed timelines stayed owned | release on completion unless `retain` |
| motion scene cleanup overwrote the next scene's camera | camera write in the view's unmount | removed (the camera foundation resets it) |
| hold tests: 137.5 ms step, `immediate` subscription, rounding, style normalization (`100%`), touch CDP sessions, momentum, re-press latency, keyboard focus vs modal, completed create ignoring interruptions | test design | corrected; re-press made state-driven in-page |
| **1 orphaned hold-clock subscription (1 of 171 stability runs)** | GSAP's sleeping ticker ticks synchronously on wake; the subscriber was added before attaching | attach first, then add; controller re-check; regression unit test (fails on the old order) |
| disabled-control test (1 of 171 runs) | disabling the focused button blurs it first (`focus-lost`) | accept either reason, then verify presses are rejected |
| StrictMode test: aborted dev-server module request at teardown | test ended while the renderer was still loading | waits for the scene |
| hardware: visibility under Playwright | Playwright keeps pages visible | real tab switch in unmodified Chrome |

## 6. Skips

15, unchanged from Phase 02.2/02.3 (viewport-specific public-site checks). No motion, renderer or composition test is skipped.
