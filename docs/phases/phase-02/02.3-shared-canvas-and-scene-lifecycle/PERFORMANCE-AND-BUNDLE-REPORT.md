# Phase 02.3 — Performance and Bundle Report

Method unchanged: `npm run analyze:bundle` (production build, Node zlib gzip level 9). Vite's build log uses a different gzip setting; compare gzip-9 figures only.

## 1. Accepted baseline and comparable measurement

| | Accepted Phase 02.2 baseline | Phase 02.3 | Difference |
|---|---|---|---|
| Entry JS | `index-C9BSxqR0.js` 263.80 kB raw / **86.13 kB** | `index-Hfj2TPMC.js` 269.72 kB raw / **88.03 kB** | +1.90 kB |
| Entry CSS | `index-DMhIFaHK.css` 24.00 kB / **5.48 kB** | `index--dZU9BrD.css` 24.19 kB / **5.53 kB** | +0.05 kB |
| **Initial JS + CSS** | **91.61 kB** (91,615 B, accepted) | **93.56 kB** (93,556 B) | **+1.94 kB (+2.12 %)** |
| Packages in the initial graph | react, react-dom, react-router, scheduler | unchanged | — |
| Hard budget | 250 kB | 37.4 % used | — |

Attribution (gzip-9 per group, stand-alone): `(app)` 9.21 → 11.32 kB (+2.11: `SceneHost` activation logic, scene registry, route→scene selection, renderer state machine and policy, WebGL 2 API check, runtime loader); `(other)` 0.62 → 1.37 kB (+0.75: Vite's dynamic-import preload helper, needed for the first `import()` in production); react-router, react-dom, react, scheduler unchanged. CSS +0.05 kB (`.scene-canvas` and the scene-presentation rules).

**Baseline decision:** the growth is below the 5 % review threshold, so the gate passes. `bundle-baseline.json` was **not** changed. **Proposed for owner review:** accept 93.56 kB as the Phase 02.3 initial baseline (the shell-side renderer integration). Optimization considered: moving the activation logic into the lazy chunk is impossible (the shell must decide *whether* to load it); the preload helper could be avoided only by disabling module preloading globally, which would slow future multi-chunk scenes.

## 2. Deferred (lazy) rendering resources

| Item | Raw | gzip-9 | When requested |
|---|---|---|---|
| Production: `RendererRuntime-*.js` (three 0.173.0, @react-three/fiber, react-reconciler, runtime, director, camera, resources) | 609.56 kB | **162.41 kB** | only when a registered scene is requested (never on public routes in Phase 02.3) |
| Diagnostics build: `RendererRuntime-*.js` | 140.50 kB | 45.41 kB | first activation |
| Diagnostics build: `three.module-*.js` | 472.63 kB | 118.09 kB | first activation |
| Scene A chunk + shared ring module | 0.72 + 0.32 kB | 0.45 + 0.24 kB | when A is first requested |
| Scene B chunk | 1.32 kB | 0.72 kB | when B is first requested |
| Scene C chunk | 1.12 kB | 0.66 kB | when C is first requested |
| Render lab page + CSS + lab scenes (diagnostics only) | 4.26 + 1.59 + 2.81 kB | 1.60 + 0.63 + 1.15 kB | lab route only |

Renderer activation transfer (production estimate): **162.41 kB gzip-9** in one chunk, within the Phase 00 "Hero 3D engine + assets ~1.5–3 MB" envelope and separate from the 250 kB initial budget. Growth is not hidden: the runtime is reported separately on every `analyze:bundle` run.

## 3. Actual browser requests

| Situation | Observed requests |
|---|---|
| Production build, all 6 public routes (cold loads) | exactly **1 script** (the entry) per page; no `RendererRuntime`, no three (renderer-production spec) |
| Diagnostics build, first activation (`/__render-lab/none` → geometry) | `RendererRuntime` 45.47 kB, `three.module` 118.49 kB, Scene A 0.72 kB, shared ring 0.32 kB (encoded = compressed body; `vite preview` gzips; see `activation-network-and-timings.json`) |
| Scene replacement A → B (first time) | only the 0.72 kB Scene B chunk |
| Repeat activations | no requests (cached modules) |

Totals: production `dist/` 18.24 MB (public media 17.06 MB, served on request); this is **not** the initial transfer.

## 4. Heavy dependency leakage

`analyze-bundle.mjs` fails if three, @react-three/fiber, @react-three/drei, gsap, zustand or test tooling reaches the initial graph (none), if more than one three.js copy is bundled (one: `node_modules/three`), if stats-gl or three-mesh-bvh appears in any chunk (none), or if diagnostics-only modules reach the production build (none). The production entry contains none of "diagnostic/geometry", "Render lab", "__ZERO_TO_RENDERING__", "__ZERO_TO_RENDER_FIXTURES__" (browser test).

## 5. Render observations (headless Chromium 160, SwiftShader software WebGL 2, 1280×720, DPR 1)

| Metric | Observed |
|---|---|
| renderer initialization (`root.configure` incl. WebGLRenderer) | 17–59 ms across runs |
| scene activation (load-start → active), first time / cached | A 39 ms, B 10 ms, C 35 ms / 2–4 ms |
| static scene idle | 0 frames per second after activation |
| continuous scene | 55 frames/s; 53 after five re-activations (no duplicate loop) |
| resource counts after 24 replacements + 10 cancellations | unchanged (GPU-RESOURCE-OWNERSHIP-AND-DISPOSAL.md) |
| Pixel 7 emulation | pixel ratio capped at 2 |

These are diagnostic measurements of a trivial scene on a software renderer: **no** claim of production 60 FPS, real-device or GPU performance.

## 6. Not measured

Lighthouse, Web Vitals (LCP, INP, CLS), throttled networks, real devices, GPU memory in bytes, long-session memory. Adaptive quality and cinematic performance work remain future phases.
