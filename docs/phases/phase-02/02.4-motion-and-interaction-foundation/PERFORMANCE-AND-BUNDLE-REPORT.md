# Phase 02.4 — Performance and Bundle Report

Method unchanged: `npm run analyze:bundle` (production build, Node zlib gzip level 9). The baseline file now holds the owner-accepted **93,556 B** (INITIAL-STATE-AND-BASELINE.md §5); review threshold 5 %, hard budget 250 kB.

## 1. Initial public entry (production build)

| | Accepted (02.3) | Phase 02.4 | Difference |
|---|---|---|---|
| Entry JS | 88.03 kB (`index-Hfj2TPMC.js`) | **88.09 kB** (`index-D_Pmo7qW.js`, 269.83 kB raw) | +0.06 kB |
| Entry CSS | 5.53 kB | **5.53 kB** (24.23 kB raw) | +0.00 kB |
| **Initial JS + CSS** | **93.56 kB** | **93.62 kB** (93,622 B) | **+0.066 kB (+0.07 %)** |
| Packages in the initial graph | react, react-dom, react-router, scheduler | unchanged | — |

Cause: `ModalDialog` now announces modal opening (`interruptions.ts`) and one CSS rule positions the canvas. **No baseline change is proposed**; the gate passes far below the threshold. `bundle-baseline.json` was not rebased by this growth.

## 2. Deferred renderer runtime (production)

`RendererRuntime-*.js`: 611.70 kB raw / **162.98 kB** gzip-9 (02.3: 162.41 kB; +0.57 kB for the render bridge and the director's transition hook). Still one three.js copy (`node_modules/three` 0.173.0); no Drei, stats-gl or three-mesh-bvh in any chunk; no diagnostics modules in production.

## 3. Motion runtime — not in the production build

No public module imports GSAP, so the production output contains **no GSAP, ScrollTrigger or Flip code** (packages in any production chunk: react, react-dom, react-router, scheduler, three, @react-three/fiber, react-reconciler). Future production features load motion behind their own lazy boundary.

## 4. Lazy chunks in the diagnostics build (where motion is exercised)

Minified chunk sizes, gzip-9 (authoritative):

| Chunk | Raw | gzip-9 | Contains |
|---|---|---|---|
| `MotionScope-*.js` | 77.39 kB | **30.16 kB** | GSAP core + CSSPlugin + MotionScope + scheduler wiring |
| `MotionLabPage-*.js` | 75.23 kB | **27.89 kB** | ScrollTrigger (+ Observer) + labs + hold controller + composition controller |
| `Flip-*.js` | 24.93 kB | **9.59 kB** | Flip plugin (loaded only by the Flip check) |
| `MotionLabPage-*.css` | 4.39 kB | 1.45 kB | lab styles |
| `DiagnosticMotionScene-*.js` / `DiagnosticCompositionScene-*.js` | 2.01 / 0.92 kB | 1.04 / 0.59 kB | diagnostic scenes |
| `motionChannels-*.js` | 1.84 kB | 0.80 kB | shared lab channels |
| `renderBridge-*.js` | 0.18 kB | 0.14 kB | bridge |
| `three.module` / R3F (`events-*.js`) / `RendererRuntime` | 473.64 / 122.15 / 20.53 kB | 118.36 / 39.97 / 6.60 kB | renderer (split differently in this build because scenes import R3F) |

Relative weight by source (unminified module code, each group gzipped alone; for proportions only): gsap-core 50.1 kB, ScrollTrigger 32.3 kB, CSSPlugin 18.6 kB, Flip 13.6 kB, Observer 7.7 kB, matrix 5.1 kB; new infrastructure: `experience/motion` 4.8 kB, `experience/interactions` 3.5 kB, `experience/composition` **1.6 kB** (Hybrid Composition overhead), motion lab UI 7.2 kB.

Activated download for a motion lab with a 3D scene (first visit, diagnostics build): entry + renderer (≈ 165 kB) + motion (30.2 kB) + lab with ScrollTrigger (27.9 kB) + scene chunks (~1–2 kB). Total `dist/` (production) 18.24 MB, of which 17.06 MB are public media served on request: **not** the initial transfer.

## 5. Runtime observations

| Measure | Environment | Result |
|---|---|---|
| DOM-only motion | headless, no canvas | completes; 0 render requests |
| Renderer frames during a 1.2 s 3D motion | headless SwiftShader | > 20; loop stays `demand` |
| Renderer frames after completion | same | 0 in 1 s |
| Continuous scene frame times | **hardware** (GTX 1650 SUPER, Chrome 159) | p50 13.3 ms, p95 13.4 ms (≈ 75 Hz display) |
| Renderer initialization | hardware | 107–221 ms |
| Hidden tab | hardware, unmodified Chrome | 0 frames/s, loop `never`; resumes at 75–76 frames/s |
| Hold clock | headless | one ticker listener only while charging/restoring; 0 subscribers when idle |
| Composition recompute | headless | on progress, scroll, resize and text-size changes; no per-frame work when idle |
| Stress counters | headless | no growth (MOTION-AND-INTERACTION-STRESS-TESTS.md) |

Not measured: long tasks during scroll (no profiler run), Lighthouse/Web Vitals, real devices, GSAP-driven 3D motion on hardware. Diagnostic geometry says nothing about cinematic 60 FPS.
