# Phase 02.0 — Baseline verification

Environment: Windows 11, Node v22.20.0, Vite 6.3.5, the existing installed `client/node_modules` (no install or update was run). Labels used below: MEASURED NOW, STATIC, HISTORICAL.

## 1. Static validation

| Check | Result |
|---|---|
| Entry points | `client/index.html` → `/src/main.jsx` → `./index.css`, `App.jsx` |
| Active import graph | `react`, the components Header, Home, LatestProjects (+ `projects.js`), AboutUs (+ OurPhilosophy), Services, ContactUs, Footer, and the 4 campaign thumbnails. No MUI, Swiper, framer-motion, Formik, Yup or axios in the active graph. |
| Public asset references | `/Zero-To-logoWhite.svg` exists; `/home_video.mp4` exists |
| References to removed files (`zero-sculpture`, `dm-sans`, `instrument-serif`, `licenses/`, `client/docs`, `campaign-preview`) in `client/src` and `client/index.html` | **None** |
| CSS references | No `url()` to removed fonts; the only `@import` is in the orphaned, unimported `style.css` |
| Package manifests / lockfiles / Vite / ESLint config | Unchanged (`git diff` empty for these paths) |
| Backend (`Server/`) | Unchanged |
| Documentation links | Relative links in the new docs point at existing files (checked before commit) |

## 2. Build, lint, tests

| Command | Before cleanup (redesign) | After cleanup (baseline) |
|---|---|---|
| `npm run build` | exit 0, built in 1.60 s | **exit 0**, built in 0.91 s |
| `npm run lint` (`eslint .`) | exit 0, no findings | **exit 0, no findings** |
| Tests | No `test` script and no test files exist | **Not available.** No test framework was introduced (dependency freeze). |
| Typecheck | No TypeScript in the project | Not applicable |

The logs are in the session scratchpad (`build-before.log`, `build-after.log`, `lint-before.log`, `lint-after.log`); the key lines are reproduced here.

## 3. Bundle sizes (MEASURED NOW, local production build)

| File | Before (redesign) | After (baseline) |
|---|---|---|
| Main JS | 157.74 kB raw, 50.91 kB gzip (Vite) | **155.08 kB raw, 50.21 kB gzip (Vite)**; 50,099 B with `gzip -9` |
| Main CSS | 13.78 kB raw, 4.34 kB gzip | **8.93 kB raw, 2.99 kB gzip**; 3,006 B with `gzip -9` |
| `index.html` | 0.96 kB | 0.52 kB |
| Fonts emitted | 59.06 kB (2 woff2) | **0** |
| Hero images emitted | 80.44 kB (2 sculpture webp) + 18.02 kB preview | **0** (the hero uses the 1.8 kB vector logo) |
| Campaign thumbnails | 277.93 kB (4 webp, lazy) | 277.93 kB (4 webp, lazy), unchanged |

Comparison with earlier figures (not the same measurement, so not directly comparable):

- Phase 01 MEASURED the **live original site** (`zero-too.vercel.app`) at 248,552 B gzip JS and 9,326 B gzip CSS.
- The redesign README reported 247.72 → 50.91 KB gzip (HISTORICAL). The "before" build above reproduces its 50.91 kB figure.

Initial requests observed at runtime: 1 HTML, 1 JS, 1 CSS and 1 SVG logo before scrolling; the campaign thumbnails load on approach. **No V3 performance target is claimed.** LCP, INP, CLS and FPS were not measured (Phase 13).

## 4. Local runtime validation (MEASURED NOW)

Command: `vite preview --port 4173 --strictPort` on the production build, opened in the in-app Chromium browser pane at `http://[::1]:4173/`.

`127.0.0.1:4173` is occupied by a `vite preview` process left from an earlier session (PID 26100, serving a "before" visual-QA build of the original site from a temp directory). It was not started by this phase and was left running. The Phase 02.0 server was stopped after testing.

| Check | Result |
|---|---|
| Application starts | PASS: title `Zero-To` |
| Rendering of all sections | PASS: Home, Latest Projects (4 cases), About Us + Philosophy, Our Services (6), Contact Form, Footer |
| Original brand assets | PASS: `Zero-To-logoWhite.svg` in the header and the hero, decoded |
| Campaign image rendering | PASS: 4/4 thumbnails decoded (`naturalWidth > 0`) with alt text |
| Original content | PASS: "THIS IS OUR WORLD", "Discover The Journey Behind Our Brand", "Our Customers Are Our Partners", original services copy, original campaign names |
| Navigation | PASS: anchors `#work`, `#studio`, `#services`, `#philosophy`, `#contact`, `#home`, `#main` |
| Mobile (375×812 emulation) | PASS: menu opens (`aria-expanded=true`), Escape closes and focus returns; no horizontal overflow (`scrollWidth - innerWidth = 0`) |
| Desktop (1024 px pane) | PASS: no horizontal overflow (only the scrollbar width) |
| Services disclosure | PASS: opens on click |
| Showreel dialog | PASS: opens with video; closes and unmounts the video |
| Contact form rendering | PASS: 4 labelled fields and a submit button. **Not submitted.** |
| Console | **No console messages** (desktop and mobile) |
| Network | No request to the contact API or any external origin during the session |

**Not verified:**

- real devices
- Safari, Firefox, iOS, Android
- reduced-motion emulation at runtime (checked statically)
- screen readers
- the form submission path

## 5. Regressions

None found. No cleanup operation had to be reverted.

## 6. Result

**The baseline builds, lints and runs locally.** It is a temporary, coherent baseline. It is not a V3 design, Hero, Projects, typography or performance acceptance.
