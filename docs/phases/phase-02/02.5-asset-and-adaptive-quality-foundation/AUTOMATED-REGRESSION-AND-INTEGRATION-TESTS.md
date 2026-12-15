# Phase 02.5 — Automated Regression and Integration Tests

All runs on Windows 11, Node, Playwright 1.66.0 with its headless Chromium (WebGL through SwiftShader) unless marked hardware. Playwright starts and stops its own servers (`reuseExistingServer: false`): production build on 4317, diagnostics build on 4318, dev server on 4319. Every browser test runs behind the network guard (`tests/e2e/fixtures.js`): any external request (including the production Contact API), any failed local request and any uncaught page error fails the test.

## 1. Totals

| Suite | Start of phase (07ffd84) | Final |
|---|---|---|
| ESLint (`npm run lint`) | exit 0 | **exit 0** |
| Typecheck (`npm run typecheck`) | exit 0 | **exit 0** |
| Unit (`npx vitest run`) | 236 passed, 11 files | **277 passed, 14 files** (+41) |
| Browser (`npx playwright test`) | 178 passed, **1 failed**, 15 skipped (194) | **209 passed, 0 failed, 15 skipped (224)** |
| Mocked contact tests (inside the browser totals) | 12 passed | 12 passed |
| Production build / bundle gate (`npm run analyze:bundle`) | exit 0 | **exit 0** |
| Dependency tree (`npm ls`) | valid | **valid**, unchanged |

The baseline failure was the load-sensitive Phase 02.4 `motion/hold.spec.js:57` real-timing test; it passed in the final run.

Browser tests per project (final run): assets-desktop 24, assets-mobile 2, chromium-desktop 49, chromium-mobile 49, motion-desktop 63, motion-mobile 3, rendering-desktop 28, rendering-mobile 3, rendering-strict-mode-dev 2, rendering-webgl-disabled 1.

**Skipped (15, unchanged from Phase 02.2–02.4A):** mobile-only or desktop-only shell checks that do not apply to the other viewport project (the mobile-menu tests on desktop, the desktop-navigation, responsive-matrix and text-zoom tests on the mobile project, and the reduced-motion sticky-stacking check on mobile).

## 2. New tests

### Unit (41)

| File | Tests | Covers |
|---|---:|---|
| `tests/unit/asset-registry-and-queue.test.ts` | 9 | registration and validation, duplicate ids, missing and circular dependencies, fallback chains, diagnostic vs production assets, variant resolution, priority order, bounded concurrency, aging |
| `tests/unit/asset-manager.test.ts` | 17 | deduplication, leases and reference counts, cancellation (queued, in flight, shared), late results disposed, re-attachment, bounded LRU cache and eviction, active-resource protection, retries, failures and fallbacks, context loss / restoration, scope integration, variant slot atomic swap |
| `tests/unit/quality-engine.test.ts` | 15 | the four profiles, start tier and caps (signals, Save-Data, software renderer), manual vs automatic, persistence and invalid stored values, sampler validity (warm-up, coverage, gaps, demand rendering), downgrade, cautious recovery, cooldown, oscillation lock, Lite adaptive scale, interruption |

### Browser (30 new tests)

| File | Project | Tests |
|---|---|---:|
| `tests/e2e/assets/loading.spec.js` | assets-desktop | 7 — GLB / external glTF / KTX2 rendered; HDR + PMREM; real progress (determinate and unknown size); deduplication; cancellation and queue; reference counting, LRU eviction, active protection; failures and fallbacks |
| `tests/e2e/assets/quality.spec.js` | assets-desktop | 7 — four tiers change the drawing buffer and variant without a new renderer; real slow-frame downgrade with cooldown; synthetic hysteresis / recovery / lock; idle demand scenes never sampled; preference persistence; Save-Data (emulated); reduced motion |
| `tests/e2e/assets/integration.spec.js` | assets-desktop | 8 — GSAP progress across tier changes (forward and reverse); Create / Decode / Transform across tier changes while charging, completed and restoring; composition alignment per tier and Lite DOM mode; ScrollTrigger progress preserved; lost-context draw probe (regression for the defect fixed in this phase); context loss with queued work, environment rebuild and readable fallback |
| `tests/e2e/assets/stress.spec.js` | assets-desktop | 2 — RESOURCE-STRESS-AND-DISPOSAL-REPORT.md |
| `tests/e2e/assets/mobile.spec.js` | assets-mobile (Pixel 7) | 2 — pixel-ratio caps per tier at DPR 2.625; integrated lab on a narrow screen |
| `tests/e2e/assets-production.spec.js` | chromium-desktop and chromium-mobile | 2 × 2 — public routes request no loader, transcoder or fixture; the lab and fixtures do not exist in the production build |
| `tests/e2e/assets/evidence.recording.js` | rendering-evidence (only with `ZT_EVIDENCE_DIR`) | 1 — integrated recording |
| `tests/e2e/hardware/hardware-assets.smoke.js` | hardware-gpu-chrome (only with `ZT_HARDWARE_GPU=1`) | 1 — HARDWARE-GPU-AND-RESPONSIVE-VERIFICATION.md |

## 3. Changes to existing tests and test infrastructure

| File | Change | Why |
|---|---|---|
| `tests/e2e/fixtures.js` | new automatic fixture `pinnedQuality`: rendering, motion and the Phase 02.4 / 02.4A hardware smoke files run with the stored preference **Ultra** | The Quality Engine now sets the pixel ratio for every scene; on SwiftShader automatic quality is capped at Balanced (scale 0.65). The first full run failed 4 legacy tests that assert the full pixel ratio (drawing-buffer sizes, composition mask alpha, touch scroll). Ultra = render scale 1, device ratio capped at 2 = exactly the accepted Phase 02.3 policy. **No legacy assertion was changed.** |
| `tests/e2e/fixtures.js` | `ZT_STACKS=1` records full stacks of page errors | diagnosis aid (used to find the lost-context defect); default behaviour unchanged |
| `playwright.config.js` | projects `assets-desktop`, `assets-mobile`; the evidence and hardware projects also match the new asset files; chromium projects ignore `assets/` | new suites |

## 4. Failures found and corrected during the phase

| Run | Failure | Cause | Correction |
|---|---|---|---|
| full run 1 | 4 legacy rendering / motion tests | quality-driven pixel ratio (above) | Ultra pin; assertions unchanged |
| full run 1 | loading cancellation, synthetic hysteresis | test assumptions (completed small file, synthetic clock gaps) | leftover-tolerant assertion; synthetic samples follow real time (`fill`) |
| assets ×3 (run 1) | context-loss test failed 2 of 3: `Cannot read properties of null (reading 'trim')` | **product defect**: three.js compiled a program on an already-lost context | renderer skips draws on a lost context; deterministic regression probe (fails without the fix with the same stack); ASSET-FAILURE-CONTEXT-LOSS-AND-RECOVERY.md §3 |
| assets ×3 (runs 2–3) | cancellation queue, real-frame cooldown, synthetic hysteresis, stress shared cancellation, tier-test teardown | timing races under heavy parallel load (a small transfer finishing early; checking the cooldown by test duration; poll windows) | slower throttling (8 KB/s; 1 KB/s with latency for the queue), cooldown checked against recorded times, feed-until loops with the cautious-recovery minimum still asserted (≥ 16 s), 60 s timeout for the five-tier test |
| assets ×3 (final) | quality persistence: `basis_transcoder.wasm net::ERR_ABORTED` | a reload aborted the transcoder fetch the KTX2 pattern had started (an abort, not a failure) | lab tests allow aborted (only aborted) requests for fixtures and the transcoder |
| full runs 2 and 4 | Phase 02.4 `motion/stress.spec.js:35`: 19 of 20 Create completions | **pre-existing load sensitivity**: the test holds for 190 ms against a 150 ms diagnostic hold; under full parallel load (the new GPU-load test saturates the CPU-based SwiftShader) one press can fall short | not weakened. Passed 5 / 5 in isolation, 3 / 3 earlier in isolation, and in the final full run. Recorded as a known load-sensitive test (risk A12) |

## 5. Stability repetitions

| Command | Result |
|---|---|
| New suites ×3 (`--project=assets-desktop --project=assets-mobile --project=chromium-desktop tests/e2e/assets tests/e2e/assets-production.spec.js --repeat-each=3`), final, after every correction | **84 / 84 passed** (0 failed, 0 flaky) |
| Context-loss tests ×5 with the Phase 02.3 recovery tests | 50 / 50 passed |
| Hardened loading + quality ×3 (6 workers) | 42 / 42 passed |
| Hardened loading + stress ×3 (6 workers) | 27 / 27 passed |
| Preference persistence ×5 | 5 / 5 passed |
| Phase 02.4 motion stress ×5 (isolated) | 5 / 5 passed |
| Earlier ×3 runs (before the corrections above) | 79/81 (2 failed: real defect), 82/84, 81/84, 83/84 — failures listed in §4 |

## 6. Mocked versus real

- Real: WebGL rendering (SwiftShader and one hardware GPU), file loading over HTTP from the local preview server, KTX2 transcoding in workers, HDR decoding and PMREM, pixel sampling of the canvas, CDP network throttling, context loss through `WEBGL_lose_context`.
- Emulated or synthetic (labelled): Save-Data (`navigator.connection` overridden by an init script), synthetic frame samples for hysteresis (flagged `synthetic` in the history), mobile viewport (device emulation), fragment-heavy GPU load to produce real slow frames.
- Mocked: contact API responses (intercepted, never sent).
