# Phase 02.2 — Performance and Bundle Report

Measurement method (unchanged from 02.1): `npm run analyze:bundle`, which runs a production build and measures with Node zlib gzip level 9. Vite's own build log uses a different gzip setting (it shows 86.23 kB for the same JS), so compare only gzip-9 figures with each other.

## 1. Before and after — initial entry

| | Phase 02.0/02.1 baseline | Phase 02.2 final | Change |
|---|---|---|---|
| Entry JS | `index-DuSL_EqC.js` 155.08 kB raw / **50.14 kB** gzip-9 | `index-C9BSxqR0.js` 263.80 kB raw / **86.13 kB** gzip-9 | +35.99 kB |
| Entry CSS | `index-CKf-WsNl.css` 8.93 kB raw / **2.99 kB** | `index-DMhIFaHK.css` 24.00 kB raw / **5.48 kB** | +2.49 kB |
| **Initial JS + CSS** | **53.13 kB** | **91.62 kB** | **+38.48 kB (+72.4 %)** |
| Hard budget (Phase 00) | ~250 kB | 250 kB, now enforced by the script (exit 1 above it) | 37 % used |
| npm packages in the initial graph | react, react-dom, scheduler | react, react-dom, **react-router**, scheduler | +react-router |

## 2. Attribution of the increase

Approximate gzip-9 per group, from the module code in the entry chunk (`initial.attribution` in `reports/bundle-report.json`). Groups are compressed separately, so they do not add up to the chunk size.

| Group | gzip-9 (stand-alone) | Reason |
|---|---|---|
| react-router (7.18.7, via react-router-dom) | 50.19 kB | **approved routing foundation**: data router, `ScrollRestoration`, links, matching. It was installed in 02.1 but unused until now |
| react-dom | 42.91 kB | unchanged dependency |
| application code `(app)` | 9.21 kB | shell, navigation, dialog, routing registry, typed content, six features |
| react | 3.18 kB | unchanged |
| scheduler | 1.94 kB | unchanged |
| other (Vite helpers) | 0.62 kB | — |

The net cost of the router inside the shared chunk is about 33 kB of the 36 kB JS increase (react and react-dom compress better alongside it). CSS grew by 2.5 kB for the token system, themes, the shell, dialogs and the new pages. This growth is accepted under §25 ("React Router and real shell functionality may legitimately increase the bundle"). `scripts/bundle-baseline.json` was re-based to 91,615 B with a `history` entry recording the previous 53,133 B baseline and this reason. The 5 % review threshold now protects the new baseline. **The re-baselining is pending owner acceptance.**

Options considered and not taken: declarative `<BrowserRouter>` (it would lose `ScrollRestoration`, and react-router barely tree-shakes); a smaller third-party router (a new dependency, not approved); per-route `lazy()` (see §3).

## 3. Route chunks

There are **no dynamic chunks** in production. All public routes are in the entry chunk. Splitting `/work` and `/work/:slug`, which share the same content and primitives, would save only a few kB from the first visit to `/`, and would add a round trip to every direct visit of a project URL. The dev-only specimen route is `lazy()` and removed from production by `import.meta.env.DEV` dead-code elimination. This is verified: no "specimen" string in `dist/assets/*.js`, and `/__design-system` renders Not found in production (e2e).

## 4. Initial request evidence (e2e)

On a cold load of `/` (production preview), the test "initial load requests one script, one stylesheet, no video and no full-size artwork" observes: exactly **1 JS** and **1 CSS** request, **0** `.mp4` or `.webm`, **0** original `project*.jpeg`. The other requests are `index.html`, the header and hero logo SVG, and campaign thumbnails only once `#work` comes within 300 px of the viewport (`useNearViewport`).

## 5. Asset loading

| Asset | Size | When loaded |
|---|---|---|
| Campaign thumbnails (4 WebP, 760²) | 88.7 / 56.6 / 67.8 / 64.9 kB | homepage: on approach (IntersectionObserver, 300 px margin), `loading="lazy"`, `decoding="async"`; archive and project pages: as needed |
| Original campaign JPEGs | 467 kB – 1.11 MB | only via `srcset` on project pages when the rendered width × DPR exceeds 760 px |
| Showreel `home_video.mp4` | 6.16 MB | only after "Play showreel" is pressed (the `<video>` element does not exist before) |
| Logos (SVG) | small | header and hero |
| Fonts | none | system stacks |

Total `dist/` is 17.63 MB, mostly copied `public/` media (22 files, 17.06 MB, served on request). This is **not** the initial transfer.

## 6. Cinematic dependency leakage

`analyze-bundle.mjs` fails if three, @react-three/fiber, @react-three/drei, gsap, zustand, vitest, @vitest, @playwright/test, playwright or typescript appears in the initial graph: **none present**. A source search finds no import of three, @react-three or gsap in `client/src`. The only `getContext` string in the production JS is React Router's `router.getContext()`, not canvas. E2e: 0 `<canvas>`, 0 WebGL contexts. The installed cinematic packages stay in `package.json` for later phases. StatsGl and BVH helpers were not introduced.

## 7. Remaining performance verification (not done)

- No Lighthouse, Web Vitals or field data. LCP, CLS and INP were not measured.
- No throttled-network or low-end CPU profiling; no real devices.
- High-DPR mobile (DPR 2.6) loads the original JPEG on project pages (up to 1.11 MB for `project3.jpeg`). Intermediate WebP sizes (for example 1200 and 1600 px) would reduce this. This is deferred because it means creating new derivative assets, which belong to the asset pipeline phase.
- The 6.16 MB showreel has no poster or lighter encodings; it remains on-demand only.
