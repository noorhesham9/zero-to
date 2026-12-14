# Phase 02.3 — Rendering Dependency Verification

## 1. Installed versions (actual `npm ls`, unchanged in this phase)

three 0.173.0 · @types/three 0.173.0 · @react-three/fiber 8.18.0 · @react-three/drei 9.122.0 (installed, **not imported**) · react / react-dom 18.3.1 · gsap 3.15.1 (installed, not imported) · zustand 5.1.0 (installed, not imported). No package was added, removed or upgraded; `package.json` and `package-lock.json` are byte-identical to 2ac9607; no `--force`, no `--legacy-peer-deps`, no overrides.

## 2. Runtime compatibility evidence

- R3F 8.18.0 peer dependencies: `react >=18 <19`, `react-dom >=18 <19`, `three >=0.133` (from its `package.json`): satisfied.
- R3F 8 APIs used: `createRoot`, `extend`, `invalidate`, `unmountComponentAtNode`, `useFrame`, `useThree` (all public exports of 8.18.0). Behaviour confirmed in the installed source: renderer created once in `configure()` (`createRendererInstance` accepts a factory), concurrent React root, declarative disposal at idle priority, `forceContextLoss()` + `dispose` 500 ms after unmount, no context-loss handling of its own.
- three 0.173 WebGLRenderer: WebGL 2 only; handles `webglcontextlost` (preventDefault) and `webglcontextrestored` (`initGLContext()` on the same renderer).
- Actual rendering: the diagnostics build renders all three scenes in Chromium 160 (WebGL 2.0, SwiftShader); 0 page errors across 112 browser tests.

## 3. Dependency tree (`npm ls three`)

`three@0.173.0` at the top level, deduped for @react-three/fiber, @react-three/drei, three-stdlib, three-mesh-bvh 0.7.8, troika, camera-controls, maath, meshline, @react-spring/three, @monogrid/gainmap-js — **except** `stats-gl@2.4.2 → three@0.170.0` (a nested second copy, through Drei).

## 4. Duplicate three.js runtime findings

| Check | Result |
|---|---|
| Production build module graph (`analyze-bundle.mjs`, new check) | every bundled three module comes from **one** directory: `node_modules/three` (0.173.0). The nested `stats-gl/node_modules/three` is not in any chunk. The script fails if two copies appear. |
| Packages in any production chunk | `@react-three/fiber`, `react`, `react-dom`, `react-reconciler`, `react-router`, `scheduler`, `three` — no Drei, no stats-gl, no three-mesh-bvh |
| Activated module graph (diagnostics build) | `RendererRuntime-*.js` + one `three.module-*.js` (118.09 kB gzip-9) + scene chunks importing it |
| Browser console | three.js's warning "Multiple instances of Three.js being imported" was **not** emitted while activating scenes A and B (lifecycle test listens for it) |
| `window.__THREE__` | set once by the single copy |

**StatsGl exclusion:** not imported; the bundle script fails if `stats-gl` enters any chunk. **BVH:** `three-mesh-bvh` 0.7.8 (deprecated upstream) is not imported; the script fails if it enters any chunk. Drei is not imported at all in Phase 02.3 (no helper was needed), so its broad dependency tree cannot leak.

No forced `overrides`/dedupe was applied: the nested stats-gl copy is harmless while stats-gl is unused.

## 5. Remaining dependency concerns

- Using Drei later must be per-helper and re-checked with the bundle script (some helpers pull stats-gl, three-mesh-bvh or troika).
- The production build warns "Some chunks are larger than 500 kB" for the lazy runtime chunk (609.56 kB raw, 162.41 kB gzip-9). It is lazy and expected; splitting three from the runtime would not reduce the activation transfer.
- R3F 8 / React 18 remain the approved pair; any React 19 / R3F 9 migration needs its own decision.
