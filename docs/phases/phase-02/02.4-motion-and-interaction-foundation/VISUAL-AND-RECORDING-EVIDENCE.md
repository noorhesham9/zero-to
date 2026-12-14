# Phase 02.4 — Visual and Recording Evidence

**TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.** All images are real compositor output of the running diagnostics build. Headless Chromium 160 (SwiftShader) at 1280×720 DPR 1 unless stated; images 01–02 on hardware.

## 1. Screenshots (`evidence/`)

| # | File | Viewport | Shows |
|---|---|---|---|
| 1 | `01-hardware-gpu-scene-a.jpg` | Chrome 159 headed, 1280×720, NVIDIA GTX 1650 SUPER | hardware GPU smoke test, Scene A |
| 1b | `02-hardware-gpu-scene-b-after-restore.jpg` | same | Scene B after real context loss/restore |
| 2 | `02-dom-only-motion-no-canvas.jpg` | 1280×720 | DOM-only GSAP motion, renderer `dormant`, no canvas |
| 3 | `03-synchronized-dom-and-3d-progress-0.5.jpg` | 1280×720 | DOM box and cube at the same progress (0.5) |
| 4 | `04-timeline-reversal.jpg` | 1280×720 | timeline reversing |
| 5a/5b | `05a-scroll-forward-pinned.jpg`, `05b-scroll-reverse.jpg` | 1280×720 | ScrollTrigger forward (pinned) and reverse |
| 6 | `06-scroll-cleanup-after-navigation.jpg` | 1280×720 | `/work` after leaving a pinned section: no spacer, scrolling works |
| 7 | `07-create-early-release-restoring.jpg` | 1280×720 | create released early, restoring |
| 7b | `07-touch-hold-modes-mobile.jpg` | Pixel 7 emulation 412×839 | touch holds |
| 8 | `08-create-completed-persists.jpg` | 1280×720 | create completed, persisting after release |
| 9 | `09a-decode-completed-while-held.jpg`, `09b-decode-restored-after-release.jpg` | 1280×720 | decode revealed while held, restored after release |
| 10 | `10a-transform-completed-while-held.jpg`, `10b-transform-restored-create-still-completed.jpg` | 1280×720 | transform while held; restored, while create stays completed |
| 11 | `11-repress-during-restoration.jpg` | 1280×720 | after re-press during restoration |
| 12 | `12a-composition-sphere-behind-front-text.jpg`, `12b-composition-sphere-in-front-of-behind-text.jpg` | 1280×720 | **Hybrid Composition**: sphere behind "IN FRONT", in front of "BEHIND" and of the "ZERO" outline |
| 13 | `13a-composition-forward-mid.jpg`, `13b-composition-reverse-mid.jpg` | 1280×720 | composition forward and reverse |
| 14 | `14-composition-mobile-390.jpg` | 390×844 | composition on a narrow viewport (wrapped headline) |
| 15 | `15-composition-dom-only-fallback.jpg` | 1280×720 | WebGL unavailable: full readable headline |
| 16 | `16-context-loss-composition-dom-only.jpg` | 1280×720 | real context loss: readable DOM composition |
| 17 | `17-ownership-hold-preempts-ambient.jpg` | 1280×720 | ownership lab: hold owns the rotation |
| 18 | `motion-stress.json`, `gpu-resource-stress.json`, `motion-stats-ownership-lab.json` | — | stress and diagnostics counters |

Other JSON: `hardware-gpu-smoke.json`, `hardware-tab-switch-run{1,2,3}.json`, `composition-interleaving-pixels.json`.

## 2. Recordings (outside Git)

Stored in `client/reports/evidence-02.4/recordings/` (git-ignored) and copied into the final external checkpoint (`…\phase-02.4-final\<timestamp>\evidence-raw\recordings\`):

| File | Content |
|---|---|
| `hybrid-composition-moving-overlap.webm` | **dedicated Hybrid Composition recording**: real sphere moving behind "IN FRONT", in front of "BEHIND" and the outline; forward, reverse, forward; real context loss → readable DOM composition; restoration |
| `unified-motion-and-reversal.webm` | DOM-only motion, then synchronized DOM + 3D motion and reversal |
| `hold-modes.webm` | create early release, create persistent completion, decode completion + restoration, transform completion + restoration |
| `native-scroll-pinned.webm` | wheel scrolling through the pinned section, forward and back |

SHA-256 values are listed in the checkpoint's `SHA256SUMS`.

## 3. What this evidence does not show

Hardware rendering of motion and composition (only the renderer smoke test ran on hardware), Safari/Firefox, real devices, final art direction.
