# Phase 02.1 — Legacy dependency and file cleanup

Implemented in commit `e24566877f25d030f10bd1fd859aac4c01483614` ("chore: remove obsolete frontend dependencies and pricing (Phase 02.1)", 19 paths).

## Usage evidence

These searches ran on 2026-12-11 before the removal:

```
grep -rnE "from ['\"](<pkg>)" client/src client/index.html client/*.js
grep -rnE "import .*(theme|style\.css|App\.css|header\.css|footer\.css|aboutUs\.css|latestProjects\.css)" client/src
```

- Only `client/src/components/Pricing/Pricing.jsx` imported `@mui/material`, `motion` (framer-motion API), `swiper` and `./pricing.css`.
- `App.jsx` did not import `Pricing` (it was unmounted since Phase 02.0).
- No other package in the removal list had any import in `client/src`.
- The same searches after the removal return no results. The removal build was byte-identical to the baseline: same output hashes `index-DuSL_EqC.js` and `index-CKf-WsNl.css`, 155.08 kB / 50.21 kB gzip JS. ESLint exited 0.

## Removal evidence

All recovery sources are in Git history at `301cf6f` (and at the original `518bc68`), in the Phase 02.0 all-refs bundle, and in `C:\workspace\zero-to-backups\phase-02.1\20261211-221712\` (manifests, lockfiles and files, with `SHA256SUMS` verified).

### npm packages (all `dependencies`)

| Item | Previous purpose | Usage evidence | Reason | Recovery source | Result |
|---|---|---|---|---|---|
| @mui/material 6.4.8 | UI kit (Pricing cards) | Imported only by unmounted `Pricing.jsx` | Pricing removed; spec forbids a UI framework | Git `301cf6f` package.json/lock | Removed |
| @mui/joy 5.0.0-beta.52 | UI kit | 0 imports | Unused; UI framework not allowed | same | Removed |
| @mui/icons-material 6.3.0 | Icons | 0 imports | Unused | same | Removed |
| @emotion/react 11.14.0, @emotion/styled 11.14.0 | MUI's CSS-in-JS engine | 0 direct imports; only needed by MUI | CSS-in-JS not allowed | same | Removed |
| @fortawesome/fontawesome-svg-core, free-brands/regular/solid-svg-icons 6.7.2, react-fontawesome 0.2.2 | Icons in the earlier site | 0 imports | Unused | same | Removed |
| motion 11.15.0 | Animation in Pricing | Imported only by `Pricing.jsx` | Pricing removed; GSAP is the single animation engine (no Framer/Motion) | same | Removed |
| swiper 11.1.15 | Pricing carousel | Imported only by `Pricing.jsx` | Pricing removed | same | Removed |
| formik 2.4.6, yup 1.6.1 | Earlier form handling | 0 imports (contact form uses native validation) | Unused | same | Removed |
| axios 1.10.0 | HTTP client | 0 imports (contact form uses `fetch`) | Unused | same | Removed |
| i18next 24.2.0, react-i18next 15.2.0, i18next-browser-languagedetector 8.0.2 | Translations | 0 imports | Unused; localisation is not in the approved scope | same | Removed |
| js-cookie 3.0.5 | Cookies | 0 imports | Unused | same | Removed |
| react-router-dom | Routing | 0 imports | **Retained**: needed for the future routed experience (02.2) | — | Retained, updated to 7.18.7 |

### Files

| Item | Previous purpose | Usage evidence | Reason | Recovery source | Result |
|---|---|---|---|---|---|
| `client/src/components/Pricing/Pricing.jsx`, `pricing.css` | Pricing section | Not mounted in `App.jsx`; no importer | Owner decision: Pricing REMOVE | Git `301cf6f`; backup `files/` | Removed |
| `client/public/MoonPricing.png`, `marsPricing.png`, `jubiterpricing.png`, `PricingbackG.jpg` | Pricing artwork | Referenced only by `Pricing.jsx` / `pricing.css` | Pricing removed | same | Removed (archived) |
| `client/src/assets/Zero-To Plans.pdf` | Pricing plans download | Referenced only by `Pricing.jsx` | Pricing removed | same | Removed (archived) |
| `client/src/theme.jsx` | MUI theme options | No importer | MUI removed | same | Removed |
| `client/src/style.css`, `client/src/App.css` (0 B) | Earlier global styles | No importer | Orphaned since Phase 02.0 | same | Removed |
| `client/src/components/header/header.css`, `header.css.map`, `header.scss` | Earlier header styles and Sass output | No importer; no Sass compiler installed | Orphaned | same | Removed |
| `client/src/components/footer/footer.css`, `aboutUs/aboutUs.css`, `LatestProjects/latestProjects.css` | Earlier section styles | No importer | Orphaned | same | Removed |
| `client/yarn.lock` | Yarn lockfile | npm is the package manager and `package-lock.json` is authoritative; the two disagreed | Two lockfiles cause non-reproducible installs | Git `301cf6f`; backup | Removed |
| Empty untracked folders `client/src/components/Loading`, `intro` | — | Empty | Housekeeping | — | Removed (not tracked) |

## Kept on purpose

- `client/public` images still referenced by nothing or by already-removed code: the backgrounds, service icons, `Zero-To-logo-wos.svg`, "magic eyes" artwork, project JPEGs and raster logos.
  - They are kept as possible owner assets for later phases.
  - Each still needs a provenance and licence record before it ships (Phase 01 asset inventory).
  - They are copied into `dist` but are never loaded by the page (see the bundle report).
- `Server/` is untouched, including its own `package.json` and lockfile.
