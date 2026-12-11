# Phase 02.1 — Dependencies & Build Foundation: delivery report

| Item | Value |
|---|---|
| Phase | 02.1, authorized by the owner's Phase 02.1 prompt |
| Date | 2026-12-11 |
| Repository / workspace / branch | `noorhesham9/zero-to` / `C:\workspace\zero-to` / `main` |
| Initial HEAD | `301cf6feffc9b5b93f1745052894fac9cd8d2f32` |
| Local commits | `e24566877f25d030f10bd1fd859aac4c01483614` (removal), `36815e20a6d0443c16924f777eb3c8937358aa16` (foundation), `6775b556731b59f76f6a4bf4cc28781469549577` (tests), plus the documentation commit that contains this report (its SHA is given in the final chat report) |
| Remote `main` | `518bc68` (unchanged; **no push**) |
| Status | **Delivered, awaiting owner acceptance.** Not accepted, not merged elsewhere, not deployed. |

## 1. Inputs read

Read in this session, before any change:

- `AGENTS.md` and `CLAUDE.md`
- the Master Specification
- the repository-strategy amendment
- the Phase 01 owner acceptance
- the Phase 02 roadmap
- the nine Phase 01 reports
- the ten Phase 02.0 reports
- the Phase 02.1 prompt

## 2. What was done

1. **Recorded the Phase 02.0 acceptance** and updated the roadmap (02.0 accepted with conditions; 02.1 delivered and awaiting acceptance; 02.2–02.6 pending).
2. **Removed Pricing** after an external, checksummed and restore-tested archive. Recorded the decision in `docs/decisions/2026-12-11-PRICING-SCOPE-DECISION.md`.
3. **Removed obsolete material.**
   - 19 packages: MUI, Emotion, Font Awesome, motion, swiper, formik, yup, axios, i18next ×3, js-cookie.
   - 9 orphan style/theme files (plus the 7 Pricing files in step 2).
   - `yarn.lock`.
   - Evidence: `LEGACY-DEPENDENCY-CLEANUP.md`.
4. **Verified and installed the V3 foundation** at exact versions:
   - Runtime: three 0.173.0, R3F 8.18.0, Drei 9.122.0, GSAP 3.15.1, Zustand 5.1.0.
   - Dev: TypeScript 5.9.3, @types/three 0.173.0, Vitest 5.1.2, Playwright 1.66.0.
   - Same-major security updates: vite 6.3.5 → 6.4.6, react-router-dom 7.6.3 → 7.18.7.
   - React 18.3.1 is kept.
5. **Security.** npm audit went from 20 advisories (1 critical / 13 high) to **2 low, dev-only**; the production tree has **0**. There was no `--force`.
6. **Added TypeScript, scripts, the bundle gate and tests.**
   - TypeScript: `allowJs`, strict for new TS.
   - The 11 required scripts.
   - A dependency-free bundle gate.
   - 14 unit tests.
   - 32 browser tests passed and 2 skipped by design, on Chromium desktop and the Chromium mobile viewport, including the mocked contact contract tests.
7. **Verified** that the legacy branch and workspace, the backend, the spec, the remote and Vercel are untouched.

## 3. Validation (final run, in `client/`)

| Command | Exit | Result |
|---|---|---|
| `npm run lint` | 0 | No findings |
| `npm run typecheck` | 0 | No errors |
| `npm run test` | 0 | 2 files, 14 tests passed |
| `npm run build` | 0 | `index-DuSL_EqC.js` 155.08 kB / 50.21 kB gzip; `index-CKf-WsNl.css` 8.93 kB / 2.99 kB gzip |
| `npm run check` | 0 | lint + typecheck + test + build |
| `npm run analyze:bundle` | 0 | Initial JS+CSS gzip-9 53,133 B = baseline (0.00 %); packages in initial graph: react, react-dom, scheduler |
| `npm run test:e2e` | 0 | 32 passed, 2 skipped (desktop: mobile-menu test; mobile: sticky reduced-motion test), Chromium only |
| `npm ls --depth=0` | 0 | No invalid or missing packages; only optional peers unmet |
| `npm audit` / `npm audit --omit=dev` | — | 2 low (dev) / 0 |
| `npm ci` (clean copy) | 0 | 354 packages; tree identical to the workspace (851 entries) |
| `npm ci` (in place) | EPERM | Blocked by pre-existing preview processes (PIDs 26100, 39576), which were not stopped |

## 4. Commits

Staging used explicit paths only. Before each commit, the staged file list was checked for `node_modules`, `dist`, `.env`, test and analysis reports, Playwright binaries, the agent pack and secret-like assignments. **None were found.**

| SHA | Message | Content |
|---|---|---|
| `e245668` | chore: remove obsolete frontend dependencies and pricing (Phase 02.1) | 19 paths |
| `36815e2` | build: add V3 dependency, TypeScript and tooling foundation (Phase 02.1) | `.gitignore`, eslint config, `package.json`, lockfile, tsconfig, vitest/playwright configs, `scripts/` |
| `6775b55` | test: add unit, browser smoke and mocked contact tests (Phase 02.1) | 5 test files |
| (docs commit) | docs: record Phase 02.0 acceptance, pricing decision and Phase 02.1 reports | Decision, 02.0 acceptance, roadmap, 13 reports |

## 5. Reports

| Report | Purpose |
|---|---|
| `INITIAL-STATE-AND-BASELINE.md` | Starting state and measured baseline |
| `VERIFIED-DEPENDENCY-COMPATIBILITY.md` | Compatibility matrix, sources and dates, duplicates |
| `DEPENDENCY-AND-LICENCE-REPORT.md` | Final dependencies, licences, GSAP licence, audit |
| `LEGACY-DEPENDENCY-CLEANUP.md` | Removal evidence table |
| `PRICING-REMOVAL-REPORT.md` | Archive, checksums, removal, verification |
| `PACKAGE-MANAGER-AND-REPRODUCIBILITY.md` | npm-only, engines, `npm ci` evidence |
| `TYPESCRIPT-AND-BUILD-CONFIGURATION.md` | tsconfig, configs, scripts |
| `AUTOMATED-TESTING-FOUNDATION.md` | Unit and browser tests, 18-check mapping, mocked contact tests |
| `PERFORMANCE-AND-BUNDLE-REPORT.md` | Before/after bundle, leakage checks |
| `LEGACY-AND-BACKEND-PROTECTION.md` | Legacy, backend, deployment and process protection |
| `REMAINING-RISKS-AND-DEFERRED-WORK.md` | Risks R1–R8, N1–N10, deferred items |
| `PHASE-02.1-ACCEPTANCE-CHECKLIST.md` | 49 items: 42 PASS, 2 PARTIAL, 0 FAIL, 5 NOT VERIFIED |

## 6. Recommendation

**READY WITH DOCUMENTED CONDITIONS** for owner review of Phase 02.2. Conditions:

1. The owner confirms the GSAP Standard licence (N6).
2. The owner accepts the in-place `npm ci` limitation, or closes the old preview servers so it can be repeated (N7).
3. The owner acknowledges that browser runtime of R3F, Drei and GSAP is unverified until a scene exists.
4. All Phase 01/02.0 conditions remain open (R1–R8).

Phase 02.2 is **not** started.
