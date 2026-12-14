# Phase 02.4A — Regression and Hardware Test Report

All commands were run in `C:\workspace\zero-to\client` on 2026-12-14. Logs are in the final external checkpoint (`state/`).

## 1. Tests added or changed

| File | Change |
|---|---|
| `tests/e2e/motion/contrastHelpers.js` | **New.** Measures screen-pixel contrast, focus rings and white surfaces, and inspects every frame via CDP screencast. |
| `tests/e2e/motion/fallback.spec.js` | **New, 11 tests:** normal hybrid; actual context loss with forced repaint and frame-by-frame white check; restoration; navigation while lost; restoration timeout; WebGL init failure; chunk failure; WebGL 2 unavailable; loading; reduced motion; light editorial window; mobile (Pixel 7 emulation). |
| `tests/e2e/hardware/hardware-composition.smoke.js` | **New**, opt-in (`ZT_HARDWARE_GPU=1`). Targeted hardware Hybrid Composition smoke test. |
| `tests/unit/renderer-state.test.ts` | **+3 tests** for `sceneVisualOf` (every status, the loss/restore/timeout path). |
| `playwright.config.js` | `motion-desktop` also matches `fallback.spec.js`; `hardware-gpu-chrome` also matches `hardware-composition.smoke.js`. |

No existing test was removed, weakened or edited.

## 2. The new tests fail on the defective Phase 02.4 code

The three corrected source files were temporarily replaced with their committed Phase 02.4 versions (`git show HEAD:<file>`). The new suite was run against them, and the fixed files were restored afterwards:

```
npx playwright test tests/e2e/motion/fallback.spec.js --project motion-desktop
→ 7 failed, 4 passed
```

| Test | On Phase 02.4 code | Failing assertion |
|---|---|---|
| actual context loss | **FAIL** | "no white intermediate frame during loss": received **1** (100% white) |
| navigation while lost | **FAIL** | "no white surface behind the section": **1** |
| restoration timeout (restoration pending phase) | **FAIL** | "no white surface behind the section": **1** |
| mobile context loss | **FAIL** | "no white surface behind the section": **1** |
| light editorial window | **FAIL** | fallback background `rgba(0, 0, 0, 0)` instead of `rgb(245, 244, 240)` |
| normal hybrid; loading | FAIL | `data-scene-visual` attribute missing (attribute check, not a visual failure) |
| init failure; chunk failure; WebGL unavailable; reduced motion | pass | These states have no lost canvas, or nothing repainted it, so they were not visually defective in 02.4. They are kept as regression guards. |

## 3. Validation sequence (after the correction)

| Command | Exit | Result |
|---|---|---|
| `npm run lint` | 0 | clean |
| `npm run typecheck` | 0 | clean |
| `npm run test` | 0 | **236 passed** (11 files); Phase 02.4: 233 |
| `npm run build` | 0 | production build |
| `npm run analyze:bundle` | 0 | initial JS + CSS **93.69 kB** gzip-9 (baseline 93.56 kB, +0.14%, within the 5% review threshold; **baseline not changed**) |
| `npm run check` | 0 | lint + typecheck + unit + build |
| `npx playwright test` (full suite) | 0 | **179 passed, 15 skipped, 0 failed** (Phase 02.4: 168 / 15 / 0) |
| `npx playwright test fallback.spec.js composition.spec.js rendering/recovery.spec.js --project motion-desktop --project rendering-desktop --repeat-each 3` | 0 | **102 / 102 passed, 0 flaky** (34 tests × 3) |
| `ZT_HARDWARE_GPU=1 npx playwright test hardware-composition.smoke.js --project hardware-gpu-chrome` | 0 | **1 passed** on the hardware GPU |

Full-suite breakdown by project (including skips):

| Project | Tests |
|---|---|
| chromium-desktop | 47 |
| chromium-mobile | 47 |
| motion-desktop | 63 (52 + 11 new) |
| motion-mobile | 3 |
| rendering-desktop | 28 |
| rendering-mobile | 3 |
| rendering-strict-mode-dev | 2 |
| rendering-webgl-disabled | 1 |

- **Skips:** the same 15 viewport-specific tests as in earlier phases.
- **Mocked contact tests:** 12 passed. FRONTEND MOCKED CONTRACT TESTS — NOT LIVE BACKEND VERIFICATION. The network guard recorded no external request.

## 4. Hardware verification

Installed Google Chrome 159.0.8154.58, headed, temporary profile, default GPU settings, no flags. WebGL renderer: **ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 SUPER (0x00002187) Direct3D11 vs_5_0 ps_5_0, D3D11)**, WebGL 2.0, viewport 1280×720, DPR 1.

| Requirement | Verified result |
|---|---|
| GSAP-driven 3D movement | progress 0 → 0.511 in 1.2 s; sphere x 51.5 → 534.7 px; 91 renderer frames during the run |
| Selective foreground/background overlap | text painted over the sphere at "IN FRONT"; sphere fully in front of "BEHIND" (5,168/5,184 blue, 0 white) |
| Forward and reverse playback | forward to 1, reverse to 0; 0 active timelines; 0 idle frames afterwards |
| Actual context loss | `WEBGL_lose_context`; 5 screencast frames, max white share 0 |
| Readable DOM fallback | headline 18.08, label 16.91, buttons 18.08, slider 11.43, focus ring 16.91:1 |
| Context restoration | sphere drawn again; 3 frames, white 0 |
| One renderer and context | rendererCreations 1, canvasElementsCreated 1, canvas/renderer/context ids 1/1/1, one `<canvas>` |

The root-cause behaviour was also reproduced on this hardware Chrome in a plain page with no application code: lost → repaint → `255,255,255`; canvas hidden → `8,9,13` (`evidence/root-cause-browser-behaviour.jsonl`).

The hardware Composition test is opt-in and is not part of the default suite, because it opens real Chrome windows. Only this one GPU was tested.

## 5. Owned processes

- The investigation preview server (port 4320) was started and stopped by this phase.
- Playwright started and stopped its own servers on ports 4317, 4318 and 4319.
- No Chrome process was left running after the hardware runs.
