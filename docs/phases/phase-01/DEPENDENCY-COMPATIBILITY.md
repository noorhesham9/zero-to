# ZERO-TO V3 — Phase 01 Dependency Compatibility

Audit date: 2026-12-11. Evidence labels are defined in [PHASE-01-AUDIT-REPORT.md](PHASE-01-AUDIT-REPORT.md).

**Method.** Versions come from `client/package.json` and `Server/package.json` (identical at HEAD and in the working tree; `git diff` shows no change to either manifest or `vite.config.js`), from `client/package-lock.json` (lockfile v3), and from each installed package's own `node_modules/<pkg>/package.json`. No install, update, audit or build command was run.

**Limitation.** External compatibility and licence statements in this report come from maintainer documentation as known at audit time. They were **not re-verified online** during Phase 01 and are labelled INFERRED. They must be re-checked against official documentation immediately before any Phase 02 install.

## 1. Existing stack

### 1.1 Frontend (`client/`)

| Package | Manifest range | Lockfile | Installed | Imported at HEAD | Imported in redesign |
|---|---|---|---|---|---|
| react | ^18.3.1 | 18.3.1 | 18.3.1 | Yes | Yes |
| react-dom | ^18.3.1 | 18.3.1 | 18.3.1 | Yes | Yes |
| vite (dev) | ^6.0.5 | 6.3.5 | 6.3.5 | Build tool | Build tool |
| @vitejs/plugin-react (dev) | ^4.3.4 | — | 4.3.4 | Build tool | Build tool |
| react-router-dom | ^7.1.1 | 7.6.3 | 7.6.3 | **No** | **No** |
| motion | ^11.15.0 | 11.15.0 | 11.15.0 | Via `framer-motion` import (10 files) | 1 orphaned file only |
| framer-motion (transitive of motion) | — | 11.15.0 | 11.15.0 | Yes | Orphan only |
| swiper | ^11.1.15 | 11.1.15 | 11.1.15 | Yes (`App.jsx`, `LatestProjects.jsx`) | Orphan only |
| @mui/material | ^6.4.8 | 6.4.8 | 6.4.8 | Yes (9 files) | Orphan only |
| @mui/joy | ^5.0.0-beta.52 | — | 5.0.0-beta.52 | **No** | No |
| @mui/icons-material | ^6.3.0 | — | — | Yes (2 icons) | No |
| @emotion/react, @emotion/styled | ^11.14.0 | — | 11.14.0 | Via MUI | No |
| formik | ^2.4.6 | 2.4.6 | 2.4.6 | Yes (Contact) | No |
| yup | ^1.6.1 | 1.6.1 | 1.6.1 | Yes (Contact) | No |
| axios | ^1.10.0 | 1.10.0 | 1.10.0 | Yes (Contact) | No |
| i18next, react-i18next, i18next-browser-languagedetector | ^24.2.0 / ^15.2.0 / ^8.0.2 | — | 24.2.0 / 15.2.0 / — | **No** | No |
| js-cookie | ^3.0.5 | — | — | **No** | No |
| @fortawesome/* | ^6.7.2 / ^0.2.2 | — | — | Yes (1 file) | No |
| eslint and plugins (dev) | ^9.17.0 | — | 9.17.0 | Lint | Lint |
| @types/react, @types/react-dom (dev) | ^18.3.x | — | — | Unused (no TypeScript) | Unused |

Findings (VERIFIED):

- **Language:** JavaScript and JSX only. No `.ts`/`.tsx` files and no `tsconfig.json`.
- **Unused at HEAD:** `react-router-dom`, `@mui/joy`, `i18next`, `react-i18next`, `i18next-browser-languagedetector`, `js-cookie`.
- **Unused in the redesign:** every runtime dependency except `react` and `react-dom` (the redesign's active code imports nothing else). The manifest was not cleaned up.
- **Two lockfiles** are committed: `client/package-lock.json` and `client/yarn.lock`. That allows the installed tree to drift depending on the package manager used.
- **No `engines` field** in either `package.json`.

### 1.2 Backend (`Server/`)

| Package | Manifest range | Installed | Used in source |
|---|---|---|---|
| express | ^5.1.0 | 5.1.0 | Yes |
| mongoose | ^8.13.2 | 8.13.2 | Yes |
| nodemailer | ^6.10.1 | 6.10.1 | Yes |
| cors | ^2.8.5 | 2.8.5 | Yes |
| dotenv | ^16.5.0 | — | Yes |
| validator | ^13.15.0 | 13.15.0 | **No usage found** in `app.js`, the model or `utils/email.js` |
| morgan | ^1.10.0 | — | **No usage found** |

### 1.3 Runtime

| Item | Value | Evidence |
|---|---|---|
| Local Node.js | v22.20.0 | VERIFIED (`node --version`) |
| Local npm | 10.9.3 | VERIFIED |
| Vercel Node.js version for `zero-too`, `zero-to` | Unknown | NOT VERIFIED (team inaccessible) |

## 2. Proposed stack compatibility matrix

| Package | Existing version | Proposed role | Compatibility | Status | Action in future phase |
|---|---|---|---|---|---|
| React | 18.3.1 | UI runtime | Compatible with every proposed package on its React 18 line | Already installed | **Keep React 18.** No upgrade or Next.js migration is needed. |
| React DOM | 18.3.1 | DOM renderer | Same | Already installed | Keep |
| Vite | 6.3.5 | Build and dev server | Compiles TypeScript natively (transpile only) | Already installed | Keep; add a type-check script |
| Node.js | 22.20.0 local | Build runtime | Vite 6 supports Node 18, 20 and 22+ (INFERRED) | Installed locally; Vercel unknown | Pin `engines` and the Vercel Node version for the V3 project |
| TypeScript | — | Engine and scene code | Works with Vite; `allowJs` allows gradual adoption | Missing | Add in Phase 02 with `allowJs`; convert new code only |
| Three.js | — | WebGL renderer | Must satisfy the R3F 8 peer range | Missing | Add, pinned to a version within R3F 8's peer range |
| React Three Fiber | — | Shared persistent Canvas | **v8 targets React 18; v9 requires React 19** (INFERRED) | Missing; requires version alignment | Use the **8.x** line |
| Drei | — | R3F helpers | **v9 pairs with R3F 8; v10 pairs with R3F 9** (INFERRED) | Missing; requires version alignment | Use the **9.x** line; import helpers individually |
| GSAP | — | Timelines | Framework-agnostic | Missing; requires licence verification | Add; verify the current licence terms first |
| ScrollTrigger | — | Scroll-linked sequences | Ships with GSAP | Missing | Add with GSAP |
| Flip | — | Shared-element transitions | Ships with GSAP | Missing | Add with GSAP |
| Zustand | — | Experience state | v5 supports React 18+ (INFERRED) | Missing | Add |
| React Router | 7.6.3 (`react-router-dom`) | Routed project URLs, history, scroll restoration | v7 supports React 18 (INFERRED) | **Already installed, unused** | Reuse the installed version |
| Vitest | — | Unit tests | Supports Vite 6 (INFERRED) | Missing | Add |
| Playwright | — | End-to-end and visual tests | Independent of the app stack | Missing | Add `@playwright/test` |
| Lighthouse | — | Performance gates | CLI or CI tool, no app dependency | Missing | Add in CI (Phase 13) |
| motion / framer-motion | 11.15.0 | Existing DOM animation | **Potential conflict** with GSAP over who owns an element's transforms | Installed | Replace in V3, or restrict to small DOM micro-interactions. Do not drive the same elements with both. |
| Swiper | 11.1.15 | Full-page slides and carousels | **Conflicts** with approved Hybrid Cinematic Scroll (native scrolling, no hijacking) | Installed | Replace in V3 |
| MUI, Joy, Emotion | 6.4.8 / 5.0.0-beta.52 / 11.14.0 | Layout and components | No role in V3; adds weight to the initial bundle | Installed | Remove in V3 |
| Formik, Yup, axios | 2.4.6 / 1.6.1 / 1.10.0 | Old contact form | Redundant with the redesign's native form | Installed | Replace with native validation and `fetch` |

## 3. Duplicate system risks

| Concern | Existing | Proposed | Risk | Recommendation |
|---|---|---|---|---|
| Animation | framer-motion | GSAP | Two engines animating the same nodes | One owner per element; GSAP for cinematic sequences |
| Scrolling | Swiper (full-page) | Native scroll + ScrollTrigger | Scroll hijacking, conflicting listeners | Remove Swiper from the V3 tree |
| State | Local `useState` | Zustand | Low | Use Zustand for experience-wide state only |
| Routing | None in use (router installed) | React Router | Low | Reuse the installed package |
| Styling | MUI `sx` + Emotion + plain CSS + SCSS output | CSS tokens | Mixed systems | One token-based CSS approach in V3 |

## 4. Bundle implications

- MEASURED NOW: the live `zero-too` frontend ships 772,240 bytes of JavaScript (248,552 bytes gzip) and 43,451 bytes of CSS (9,326 bytes gzip). `zeroto-eg` ships 248,030 bytes gzip of JavaScript.
- ESTIMATED: Three.js plus R3F plus GSAP add substantial weight. To meet the proposed 250 KB compressed budget for initial JS and CSS, V3 must remove MUI, Emotion, Swiper and framer-motion from the initial shell and load the 3D engine through dynamic `import()` after the shell renders.
- STATIC: neither HEAD nor the redesign uses dynamic imports, `React.lazy` or route-level splitting.

## 5. Licences

| Item | Licence | Evidence |
|---|---|---|
| DM Sans | SIL OFL 1.1 | VERIFIED (`client/public/licenses/DM-Sans-OFL.txt`) |
| Instrument Serif | SIL OFL 1.1 | VERIFIED (`client/public/licenses/Instrument-Serif-OFL.txt`) |
| Candidate V3 fonts: Space Grotesk, Archivo Black, Manrope, Inter, IBM Plex Mono, Bodoni Moda | Distributed by Google Fonts under SIL OFL 1.1 | INFERRED; verify each family and keep licence files in the repository |
| React, Vite, Three.js, R3F, Drei, Zustand, React Router, Vitest, Playwright | MIT or Apache-2.0 | INFERRED; verify at install |
| GSAP, ScrollTrigger, Flip | GSAP's own "Standard" licence, now free of charge including plugins, with conditions | INFERRED; **requires licence verification** before Phase 02 install |
| Google Fonts in the committed baseline (Boldonse, Caveat, Funnel Sans, Roboto, Tangerine) | OFL or Apache, loaded externally | INFERRED |
| Server packages (Express, Mongoose, Nodemailer, cors, dotenv) | MIT / MIT-0 | INFERRED |

## 6. Recommended versions (to verify at install time)

| Package | Recommended line | Reason |
|---|---|---|
| react, react-dom | Stay on 18.3.x | Installed, stable, supported by the whole proposed stack |
| @react-three/fiber | 8.x | React 18 compatibility |
| @react-three/drei | 9.x | Pairs with R3F 8 |
| three | Latest within R3F 8's peer range | Avoid peer conflicts |
| gsap | Current 3.x | Includes ScrollTrigger and Flip |
| zustand | 5.x | React 18+ |
| react-router-dom | 7.6.3 (installed) | Already present |
| typescript | Current 5.x | `allowJs` migration |
| vitest | Line matching Vite 6 | Shared config |
| @playwright/test | Current | Independent |

No version was installed or tested during Phase 01.

## 7. Packages requiring further verification

1. `@react-three/fiber` 8.x and `@react-three/drei` 9.x peer ranges against React 18.3.1 and the chosen `three` version.
2. GSAP licence terms for commercial use, including plugins.
3. Vitest version compatibility with Vite 6.3.5.
4. Licences of the candidate V3 fonts.
5. The Node.js version configured on Vercel for any V3 project.
6. Whether `validator` and `morgan` on the server are truly unused (no usage found by search; runtime not checked).
