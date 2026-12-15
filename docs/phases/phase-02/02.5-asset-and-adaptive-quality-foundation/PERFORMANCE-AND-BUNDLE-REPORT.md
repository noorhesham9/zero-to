# Phase 02.5 — Performance and Bundle Report

Command: `npm run analyze:bundle` (production build, Node zlib gzip level 9 — the same method as Phase 02.2–02.4A). Raw output: `client/reports/bundle-report.json` (regenerated, not committed) and the scratch log `final/analyze.log`.

## 1. Initial public entry (what every visitor downloads)

| Measure | Accepted baseline | Phase 02.5 start (07ffd84) | Phase 02.5 final | Change vs baseline |
|---|---:|---:|---:|---:|
| Initial JS (gzip-9) | 88.03 kB | 88.12 kB | **88.13 kB** | +0.10 kB |
| Initial CSS (gzip-9) | 5.53 kB | 5.57 kB | **5.57 kB** | +0.04 kB |
| **Initial JS + CSS** | **93.56 kB** | 93.69 kB | **93.70 kB** | **+0.14 kB (+0.15 %)** |
| npm packages in the initial graph | react, react-dom, react-router, scheduler | same | same | none added |

Phase 02.5 added **+0.01 kB** to the initial entry (93.69 → 93.70; not attributed further at this size). The Asset Manager, Quality Engine and loaders are all outside the initial entry. The 0.13 kB above the accepted baseline was already present at the start of the phase (Phase 02.4A). **The accepted baseline (93.56 kB) is not rebased**; the script's gate (250 kB budget, forbidden packages) passes. No baseline adjustment is proposed.

## 2. Deferred rendering runtime (loaded only when a scene activates)

| Chunk | Phase 02.4 | Phase 02.5 | Change |
|---|---:|---:|---:|
| `RendererRuntime` (three, R3F, reconciler, Scene Director, Asset Manager core, Quality Engine) | 162.98 kB | **189.02 kB** | +26.04 kB |

The renderer chunk now also contains the Asset Manager (registry, queue, cache, leases, variant slots), the Quality Engine (profiles, sampler, controller) and the three.js classes that the loaders reference: three.js is a single module that Rollup keeps inside this chunk, so classes used by the lazy loaders are retained there once rather than duplicated. Per-module attribution of the 26 kB was not measured. **Still one three.js runtime copy** (analyzer: `three.js 0.173.0: 1 runtime copy bundled`).

## 3. Deferred asset loaders (each loaded only when an asset of that family is first requested)

| Chunk | Contents | gzip-9 |
|---|---|---:|
| `modelLoader` | GLTFLoader, model facts, per-instance cloning | 14.99 kB |
| `textureLoader` | KTX2Loader (+ worker glue), standard texture path, role colour spaces | 24.55 kB |
| `environmentLoader` | RGBELoader, PMREM integration | 2.45 kB |
| `imageLoader` | `HTMLImageElement` decode path (no three.js) | 0.57 kB |

## 4. Decoder resources (fixed names, own origin, fetched only for KTX2)

| File | Raw | gzip-9 |
|---|---:|---:|
| `/vendor/basis/basis_transcoder.js` | 57,529 B | 15.14 kB |
| `/vendor/basis/basis_transcoder.wasm` | 527,333 B | 247.53 kB |

Fetched once per page by the KTX2 worker pool when the first KTX2 texture loads; never by the initial entry or by non-KTX2 scenes (verified: `assets-production.spec.js` records no transcoder request on any public route). Draco / Meshopt decoders are not included.

## 5. Diagnostic assets (diagnostics build and dev server only)

Fixtures under `/__diagnostics-assets/` (manifest with sizes and SHA-256): marker GLB Ultra / High / Balanced 113,944 / 29,452 / 8,340 B; poster PNG 4,177 B; external glTF 1,906 B + `.bin` 840 B + albedo PNG 607 B; KTX2 pattern 5,856 B; studio HDR 8,314 B; deliberately broken files 33–3,513 B. **None exist in the production build** (`dist/` has no `__diagnostics-assets` directory; grep of `dist/` for `__asset-lab`, `__diagnostics-assets`, the diagnostic globals and the evidence label: 0 matches; the diagnostics-only `?restoreTimeoutMs` override is compiled out).

## 6. Activated downloads (measured in the labs)

- Integrated recording (assets scene through all four tiers, integrated composition, HDR): **25 asset requests**, 3 deduplicated, 13 cache hits, 0 failures (`evidence/recording-identities.json`).
- Tier switch cost: one model variant per tier the first time (8–114 KB), then cache hits; Lite uses a 4 KB poster.
- Save-Data: the optional HDR environment is deferred (not requested) and automatic quality is capped at Lite.

## 7. Runtime observations

- Quality changes are applied as a drawing-buffer pixel-ratio change on the same renderer: `qualityApplications` increments; canvas, renderer and context identifiers never change (desktop, mobile emulation and hardware).
- Hardware GPU (GTX 1650 SUPER): p50 13.3 ms frame time for the continuous diagnostic scene at every tier (vsync-bound); diagnostic-only, not a cinematic measurement.
- SwiftShader: automatic quality is capped at Balanced (software renderer detected); a fragment-heavy diagnostic load produces a real downgrade to Lite.
- Demand-rendered idle scenes produce no samples (no false downgrade) — `quality.spec` "demand-rendered idle scenes are never sampled as slow frames".

## 8. Total build size

Total `dist/` 19,034.42 kB, dominated by existing media in `public/` (17,060 kB: video and images, served on request). This is not the initial loading cost.

## 9. Not measured

Lighthouse, Web Vitals, real-network timing, GPU memory in bytes, mobile hardware.
