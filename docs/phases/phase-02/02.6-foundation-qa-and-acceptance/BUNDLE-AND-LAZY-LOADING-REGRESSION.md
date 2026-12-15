# Phase 02.6 — Bundle and Lazy-Loading Regression

**Result: PASS.** The accepted baseline stays at **93.56 kB**.

## 1. Sizes (gzip level 9)

| Part | Size | Loaded |
|---|---|---|
| Initial JavaScript and CSS | 93.72 kB (+0.17 % against the baseline; limit 250 kB) | first visit |
| Renderer chunk (three.js, React Three Fiber) | 191.81 kB | only when a scene is requested |

| Model, texture, environment, image loader | 14.99, 24.55, 2.45, 0.57 kB | first asset of that kind |
| Basis transcoder, JavaScript and WASM | 15.14 and 247.53 kB | first KTX2 texture |
| GSAP with ScrollTrigger and motion scopes; Flip | 30.18; 9.59 kB | diagnostics build only, no public page uses them yet |
| Asset Manager and Quality Engine | 13.01 kB | measured in the diagnostics build; in production they are part of the renderer chunk |

Compared with Phase 02.5, the renderer chunk grew from 189.02 to 191.81 kB (+1.5 %) through the corrections of this phase. All loaders and the transcoder kept their size.

The public site requests no scene yet, so it downloads only the first row plus images.

## 2. Isolation

| Check | Result |
|---|---|
| Forbidden packages in the initial entry (three, gsap, loaders) | none |
| Packages in the initial graph | react, react-dom, react-router, scheduler |
| Lab pages, scenes and fixtures in the production build | none; diagnostics build only |
| Family loaders (model, texture, environment, image) | separate chunks, loaded at first use |
| Local file paths or diagnostic globals in the production files | none found |
| Two consecutive production builds | 36 files, byte-identical |

Evidence: `scripts/analyze-bundle.mjs`, `home.spec.js` and `routing.spec.js` (request checks), architecture audit (no lab module in the initial graph).

## 3. Open points

| Point | Class |
|---|---|
| The renderer chunk uses part of the hero budget of 1.5–3 MB | CONDITION (R13): hero assets must fit the remaining budget |
| Build warning about chunks above 500 kB (uncompressed) | expected for three.js; not hidden |
| Cache headers for hashed files | recommended later: one year, `immutable`; `index.html` without caching. Needs deployment authorization |
| Cache for `/vendor/basis/` | the file names carry no hash, so cache them for one day with revalidation, or put the version in the path before using `immutable`. The same rule applies to future creative assets: versioned file names first, long cache second |
