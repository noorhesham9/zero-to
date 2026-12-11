# Phase 02.1 — Performance and bundle report

Tool: `npm run analyze:bundle` (`client/scripts/analyze-bundle.mjs`).

- It is dependency-free: Vite's JavaScript API, `node:zlib` and `node:fs`. No analyzer package was added.
- It runs a production build and collects Rollup's module graph per chunk.
- It measures the initial entry and its static imports, the dynamic chunks, emitted assets and copied `public/` files, each separately.
- It fails if a cinematic or test package enters the initial entry, and flags any growth above 5 % against `scripts/bundle-baseline.json`.
- The report is written to `client/reports/bundle-report.json` (git-ignored).

## 1. Before / after

| Measure | Phase 02.0 baseline (`301cf6f`) | Phase 02.1 final | Change |
|---|---|---|---|
| Initial JS (`index-DuSL_EqC.js`) raw | 155,081 B | 155,081 B (same content hash) | 0 |
| Initial JS gzip (Vite report) | 50.21 kB | 50.21 kB | 0 |
| Initial JS gzip -9 (Node zlib) | 50,142 B | 50,142 B | 0 |
| Initial CSS (`index-CKf-WsNl.css`) raw / gzip -9 | 8,926 B / 2,991 B | same (same content hash) | 0 |
| **Initial JS + CSS gzip -9** | **53,133 B** | **53,133 B** | **0.00 %** (threshold 5 %) |
| Dynamic chunks | none | none | — |
| Emitted src assets (4 lazy campaign WebP) | 277.93 kB | 277.93 kB | 0 |
| Copied `public/` files | 26 files, ≈ 25.92 MB | 22 files, 17.06 MB | −4 files (pricing images), −8.86 MB |
| Total `dist` | 26,364,429 B | 17,502,460 B | −8.86 MB |
| npm packages in the initial graph | react, react-dom, scheduler | react, react-dom, scheduler | none added |

The baseline gzip -9 figure was re-measured with Node zlib on the identical files. The earlier GNU `gzip -9` figures (50,099 / 3,006 B) differ only by compressor implementation.

Total `dist` is **not** the transfer size. Public files (the showreel video, backgrounds, unused images) are downloaded only when referenced. Today the page references two logo SVGs and, only when the showreel opens, `/home_video.mp4`.

## 2. Cinematic and test leakage

| Check | Method | Result |
|---|---|---|
| three, @react-three/fiber, @react-three/drei, gsap, zustand, vitest, @vitest/*, @playwright/test, playwright(-core), typescript in the initial graph | Rollup module graph (`analyze-bundle.mjs`) | **None** |
| Same, by string search in the shipped JS | `grep` for `REVISION="173"`, `GreenSock`, `ScrollTrigger`, `zustand`, `react-three`, `vitest`, `@playwright` in `dist/assets/*.js` | **0** matches each |
| `<canvas>` or `modulepreload` in `dist/index.html` | `grep` | **0** |
| WebGL context at load | Not created (no code imports three). Not separately instrumented. | — |

`index.html` loads exactly one module script and one stylesheet.

## 3. Not measured

- Lighthouse / Core Web Vitals (no Lighthouse CI is authorized).
- Throttled-network or CPU timings.
- Real-device performance.
- GPU, 3D or memory performance: there is no 3D yet.

The figures above are byte measurements only.
