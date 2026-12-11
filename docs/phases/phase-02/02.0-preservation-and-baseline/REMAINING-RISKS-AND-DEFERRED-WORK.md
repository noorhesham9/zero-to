# Phase 02.0 — Remaining risks and deferred work

None of the Phase 01 findings below was resolved in Phase 02.0, and none was investigated further (Vercel and backend freezes). IDs refer to `docs/phases/phase-01/V3-IMPLEMENTATION-RISKS.md` §10.

## 1. Unresolved risks

| Risk | Status after 02.0 | Responsible phase |
|---|---|---|
| R02 Production contact API returns HTTP 500 (MEASURED in Phase 01, GET only) | Open. Not re-tested; no request sent. | Separately authorized backend remediation; Phase 09 |
| MongoDB connection root cause (INFERRED from the `Server/api/index.js:20-22` catch) | Unconfirmed | Same as R02 (needs runtime logs from the inaccessible Vercel team) |
| R01 Deployment isolation. **Worse under the new strategy:** `main` is now the V3 branch and is Git-linked to the production projects `zero-too` and `zero-to`, so a push to `main` could deploy V3 work to production. | Open; deferred by owner decision | Separately authorized deployment phase, before any push |
| R03 Staging would hit the production database and inbox | Open | Deployment / Phase 09 |
| R09 No SPA fallback (deep links 404) | Open | Deployment phase (02.2 adds routing in code only) |
| R10 Asset cache headers `max-age=0` | Open | 13 / deployment |
| R14 Missing campaign source material | Open; owner input | 06 (hybrid strategy approved) |
| R15 Missing authentic team or studio photography | Open; owner input | 08 (adaptive strategy approved) |
| R16 Unverified asset licences (backgrounds, stock, pricing art, video, future fonts) | Open | 03 / owner |
| R13 Dependency compatibility (R3F 8 / Drei 9 / React 18 peers, GSAP licence, Vitest vs Vite 6) needs verification against official sources before installation | Open | **02.1** |
| R12 Initial JS budget | Baseline now 50.21 kB gzip JS (MEASURED, local build), but the manifest still lists unused heavy libraries | 02.1 / 13 |
| Live performance (LCP, INP, CLS, FPS) never measured | Open | 13 |
| R07 Unsupported campaign claims | Mitigated in the baseline copy (removed); evidence still needed for any reuse | 06 / owner |
| R04 Redesign only existed in the working tree | **Resolved** by the verified external backup | — |
| R05 / R06 Redesign headline, philosophy, AI sculpture | **Resolved in the baseline** (removed or restored) | — |
| R11 Two lockfiles (`package-lock.json`, `yarn.lock`) | Open (dependency freeze) | 02.1 |
| R24 Hold interactions made identical by mistake | Open (not implemented) | 02.4 |
| R27 No test infrastructure | Open (no tests exist) | 02.1 / 02.6 |

## 2. Deferred work created or confirmed by 02.0

| Item | Phase |
|---|---|
| Remove orphaned original files (`theme.jsx`, `style.css`, `App.css`, `Pricing.jsx` + `pricing.css`, header/footer/about/latestProjects CSS and SCSS) together with the legacy dependencies they import (MUI, Joy, Emotion, Swiper, motion, Formik, Yup, axios, i18next, js-cookie, Font Awesome) | 02.1 (after owner decides on pricing) |
| Re-introduce adaptive capability checks (preserved in the backup) as Quality Engine inputs | 02.5 |
| Typography selection and licensing; design tokens (Chromatic Multiverse) | 02.2 / 03 |
| SEO metadata (description, Open Graph, canonical) | 13 |
| V3 Hero with **FROM ZERO. TO EVERYTHING.** and Living Zero | 03 / 04 |
| Final contact form with optional services and budget fields | 09 |
| Owner inputs: canonical campaign names, claim evidence, service definitions, pricing in or out, contact details, team imagery, logo master | Owner (see `CONTENT-INVENTORY.md` §5) |

## 3. Environment notes

- A `vite preview` process from an earlier session (PID 26100, `127.0.0.1:4173`, serving a temp "before" build) is still running. It does not belong to Phase 02.0 and was left untouched. The owner may stop it.
- Disk C: had about 14 GB free at backup time. The backup uses about 161 MB.
