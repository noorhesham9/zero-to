# Phase 02.1 — Dependency and licence report

Date: 2026-12-11. All versions below are exact installed versions (`node_modules/<pkg>/package.json`). Compatibility evidence is in `VERIFIED-DEPENDENCY-COMPATIBILITY.md`.

## 1. Final direct dependencies

### Runtime (`dependencies`)

| Package | Before | After | Specifier | Action | Used by the app today |
|---|---|---|---|---|---|
| react | 18.3.1 | 18.3.1 | `^18.3.1` | Retained | Yes |
| react-dom | 18.3.1 | 18.3.1 | `^18.3.1` | Retained | Yes |
| react-router-dom | 7.6.3 | 7.18.7 | `7.18.7` | Retained, same-major security update | No (reserved for 02.2 routing) |
| three | — | 0.173.0 | `0.173.0` | Added | No |
| @react-three/fiber | — | 8.18.0 | `8.18.0` | Added | No |
| @react-three/drei | — | 9.122.0 | `9.122.0` | Added | No |
| gsap | — | 3.15.1 | `3.15.1` | Added | No |
| zustand | — | 5.1.0 | `5.1.0` | Added | No |

None of the added runtime packages is imported by `client/src`; they are imported only by `tests/unit/foundation-dependencies.test.ts`. The bundle analysis confirms they are absent from the production build (`PERFORMANCE-AND-BUNDLE-REPORT.md`).

### Development (`devDependencies`)

| Package | Before | After | Action |
|---|---|---|---|
| vite | 6.3.5 | 6.4.6 (`6.4.6`) | Same-major security update; required by Vitest 5 |
| typescript | — | 5.9.3 | Added |
| @types/three | — | 0.173.0 | Added |
| vitest | — | 5.1.2 | Added |
| @playwright/test | — | 1.66.0 | Added (Chromium browser only, installed in the user cache, not the repo) |
| @vitejs/plugin-react, eslint, @eslint/js, eslint-plugin-react, -hooks, -refresh, globals, @types/react, @types/react-dom | unchanged | unchanged | Retained |

Removed: 19 runtime packages (see `LEGACY-DEPENDENCY-CLEANUP.md`).

## 2. Licences

### Direct packages

| Package | Licence (installed manifest) | Notes |
|---|---|---|
| react, react-dom, react-router-dom, react-router | MIT | |
| three, @types/three | MIT | three.js LICENSE file confirmed |
| @react-three/fiber, @react-three/drei | MIT | |
| zustand | MIT | |
| gsap | `Standard 'no charge' license: https://gsap.com/standard-license.` | See §3 |
| vite, vitest | MIT | |
| typescript | Apache-2.0 | |
| @playwright/test, playwright-core | Apache-2.0 | Chromium binary is downloaded by Playwright from `cdn.playwright.dev` into `%LOCALAPPDATA%\ms-playwright`; it is not in the repository |

### Full production dependency tree (`npm ls --omit=dev --all`, 89 packages)

| Licence | Count | Packages (if few) |
|---|---|---|
| MIT | 78 | — |
| Apache-2.0 | 4 | @mediapipe/tasks-vision 0.10.17, hls.js 1.7.5, promise-worker-transferable 1.0.4, draco3d 1.5.9 |
| ISC | 3 | potpack 1.0.2, which 2.0.2, isexe 2.0.0 |
| BSD-3-Clause | 2 | ieee754 1.2.1, @webgpu/types 0.1.74 |
| GSAP Standard "no charge" | 1 | gsap 3.15.1 |
| No `license` field | 1 | webgl-constants 1.1.1 (via Drei → detect-gpu). Its shipped `LICENSE` file is **MIT** (© 2019 Tim van Scherpenzeel). |

No copyleft (GPL/LGPL/AGPL) licence was found in the production tree. Apache-2.0 packages require keeping their NOTICE/licence text if redistributed in bundled form; none of them is in the current bundle.

## 3. GSAP licence

Source: https://gsap.com/standard-license (fetched 2026-12-11; effective date stated as 2025-04-30). Summary, not legal advice:

- GSAP and **all of its plugins**, including ScrollTrigger and Flip, are free to use, including on commercial projects.
- Restrictions:
  - You may not use GSAP in a product that competes with Webflow's no-code visual animation tools.
  - You may not reverse-engineer GSAP to build such a product.
  - You may not remove its copyright notices.
- No attribution is required.
- Webflow may change or terminate the licence.
- The npm package has no LICENSE file. The licence is referenced by the `license` field and the notice in each distributed file.
- The plugins used by the future engines are present in the public npm package: `gsap/ScrollTrigger.js`, `gsap/Flip.js`, `gsap/dist/ScrollTrigger.min.js`. No private registry or token was used.
- **No purchase was made.** A ZERO-TO agency marketing site does not fall under the competing-product restriction, but **the owner should confirm** this licence assessment before launch (`REMAINING-RISKS-AND-DEFERRED-WORK.md`).

## 4. Security (`npm audit`)

| Snapshot | Critical | High | Moderate | Low | Total |
|---|---|---|---|---|---|
| After removing obsolete packages (pre-existing state) | 1 | 13 | 3 | 3 | 20 |
| After installing the stack, incl. vite 6.4.6 and react-router-dom 7.18.7 | 1 | 9 | 3 | 3 | 16 |
| **Final** (after targeted transitive updates) | **0** | **0** | **0** | **2** | **2** |
| **Final, production dependencies only** (`npm audit --omit=dev`) | 0 | 0 | 0 | 0 | **0** |

### Remediation applied (no `--force`, no `audit fix --force`, no overrides)

1. **Direct packages, within their major version.**
   - `vite` 6.3.5 → 6.4.6 resolves every advisory npm audit reported against vite 6.3.5.
   - `react-router-dom` / `react-router` 7.6.3 → 7.18.7 fixes the advisories in the then-unused router.
2. **Lockfile-only refresh of transitive packages within the ranges their parents already declare.**

   Command: `npm update cross-spawn brace-expansion minimatch flatted js-yaml nanoid picomatch postcss rollup source-map-js yaml @babel/core ajv @humanfs/node browserslist @eslint/plugin-kit`

   `package.json` did not change (verified with `diff`). Resulting versions:

| Package | Resolved | Reached via |
|---|---|---|
| cross-spawn | 7.1.2 | eslint; Drei → cross-env (Node CLI, never bundled) |
| brace-expansion / minimatch | 1.1.22 / 3.1.5 | eslint, eslint-plugin-react |
| flatted / js-yaml / ajv / @humanfs/node | 3.6.1 / 4.3.3 / 6.15.0 / 0.16.8 | eslint |
| nanoid / postcss / source-map-js / yaml / rollup / picomatch | 3.3.20 / 8.5.35 / 1.3.0 / 2.9.1 / 4.70.2 / 4.0.7 | vite |
| @babel/core / browserslist | 7.29.19 / 4.29.6 | @vitejs/plugin-react |
| @eslint/plugin-kit | 0.2.8 | eslint 9.17.0 |

### Remaining findings (disclosed)

| Package | Severity | Exposure | Path | Remediation |
|---|---|---|---|---|
| @eslint/plugin-kit < 0.3.4 | Low (ReDoS in ConfigCommentParser) | **Development only** (linting of our own files) | eslint 9.17.0 → @eslint/plugin-kit 0.2.8 | Needs ESLint ≥ 9.26 (same major). Deferred to avoid widening this phase's lint-rule surface. Recommended for 02.2. |
| eslint 9.17.0 | Low (reported through the above) | Development only | direct | Same |

There are no unresolved critical, high or moderate findings, and the production dependency tree reports 0 vulnerabilities.

## 5. Deprecation warning

`npm warn deprecated three-mesh-bvh@0.7.8: Deprecated due to three.js version incompatibility. Please use v0.8.0`. This is a transitive dependency of Drei 9.122.0, which declares `^0.7.8`. Recorded as a risk; it was not overridden.
