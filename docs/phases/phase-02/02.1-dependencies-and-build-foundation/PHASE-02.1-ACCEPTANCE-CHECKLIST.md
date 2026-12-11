# Phase 02.1 — Acceptance checklist

Status values:

- **PASS**: verified with recorded evidence.
- **PARTIAL**: done, with a stated limitation.
- **FAIL**
- **NOT VERIFIED**: could not be checked in this phase.

This checklist is the agent's self-assessment. It is **not** owner acceptance.

## A. Starting state and governance

| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | Mandatory documents read in this session | PASS | Delivery report §1 |
| 2 | Start state matched: HEAD `301cf6f`, clean tree, remote `518bc68`, legacy `75a0118` | PASS | INITIAL-STATE-AND-BASELINE §1 |
| 3 | Phase 02.0 owner acceptance recorded (31/1/0/1 = 33) | PASS | `02.0-preservation-and-baseline/PHASE-02.0-OWNER-ACCEPTANCE.md` |
| 4 | Roadmap updated: 02.0 accepted with conditions, 02.1 delivered and awaiting acceptance, 02.2–02.6 pending | PASS | `PHASE-02-IMPLEMENTATION-ROADMAP.md` |
| 5 | Baseline build, lint and bundle measured before changes | PASS | INITIAL-STATE-AND-BASELINE §4 |

## B. Pricing

| # | Item | Status | Evidence |
|---|---|---|---|
| 6 | Pricing component, styles and assets archived externally with checksums, and a restoration test | PASS | PRICING-REMOVAL-REPORT §1 |
| 7 | Pricing implementation, assets, references and Pricing-only packages removed | PASS | Commit `e245668`; grep returns nothing |
| 8 | Decision record created; budget field kept for Phase 09 | PASS | `docs/decisions/2026-12-11-PRICING-SCOPE-DECISION.md` |
| 9 | Browser test confirms no Pricing | PASS | AUTOMATED-TESTING-FOUNDATION §3 check 15 |

## C. Dependency verification

| # | Item | Status | Evidence |
|---|---|---|---|
| 10 | Peers, engines and licences verified from the registry and official docs, with URLs and dates | PASS | VERIFIED-DEPENDENCY-COMPATIBILITY §1 |
| 11 | React 18.3.1 retained; no framework migration | PASS | `npm ls` |
| 12 | R3F 8.x / Drei 9.x / three compatible versions selected | PASS | Matrix + execution smoke test |
| 13 | No `--force`, `--legacy-peer-deps` or overrides | PASS | `package.json`; install logs |
| 14 | Exact versions for new dependencies | PASS | `package.json` |
| 15 | Single React copy; duplicates identified | PASS | PACKAGE-MANAGER §3 |
| 16 | Browser runtime of R3F, Drei and GSAP plugins | NOT VERIFIED | No Canvas or scene authorized in 02.1 |

## D. Licences and security

| # | Item | Status | Evidence |
|---|---|---|---|
| 17 | Licences of direct and transitive production packages recorded, including GSAP | PASS | DEPENDENCY-AND-LICENCE-REPORT §2–3 |
| 18 | No purchase | PASS | — |
| 19 | `npm audit` final: 0 critical, 0 high, 0 moderate; production tree 0 | PASS | DEPENDENCY-AND-LICENCE-REPORT §4 |
| 20 | Remaining low advisories disclosed with remediation | PARTIAL | 2 low (ESLint 9.17 dev tool), deferred to 02.2 |
| 21 | GSAP Standard licence suitability confirmed by the owner | NOT VERIFIED | Owner confirmation pending (risk N6) |

## E. Legacy cleanup and package manager

| # | Item | Status | Evidence |
|---|---|---|---|
| 22 | Obsolete packages and orphan files removed, with an evidence table | PASS | LEGACY-DEPENDENCY-CLEANUP |
| 23 | React Router retained | PASS | `package.json` |
| 24 | npm only; `yarn.lock` removed; engines documented | PASS | PACKAGE-MANAGER §1 |
| 25 | `npm ci` reproducible | PARTIAL | Clean-copy `npm ci` exit 0 and identical 851-entry tree. In-place `npm ci` blocked (EPERM) by pre-existing preview processes that were not stopped. |
| 26 | Backend lockfiles untouched | PASS | Hashes identical |

## F. TypeScript, scripts and build

| # | Item | Status | Evidence |
|---|---|---|---|
| 27 | Minimal tsconfig: allowJs, strict for new TS, react-jsx, DOM, bundler, noEmit | PASS | TYPESCRIPT-AND-BUILD-CONFIGURATION §1 |
| 28 | `npm run typecheck` exit 0 | PASS | check.log |
| 29 | All 11 required scripts exist and are real | PASS | §4 of the same report |
| 30 | Interactive scripts (`test:watch`, `test:e2e:ui`) exercised | NOT VERIFIED | Interactive; same configuration as their verified counterparts |
| 31 | `npm run build` and `npm run lint` exit 0 | PASS | check.log |
| 32 | `npm run check` exit 0 | PASS | check.log |

## G. Tests

| # | Item | Status | Evidence |
|---|---|---|---|
| 33 | Vitest: campaign data, TS smoke, dependency import smoke (14/14) | PASS | AUTOMATED-TESTING-FOUNDATION §2 |
| 34 | Playwright on a dedicated owned port (4317), no reuse of other servers | PASS | §3 |
| 35 | 18 smoke checks on Chromium desktop and mobile viewport (32 passed, 2 skipped by design) | PASS | §3 table |
| 36 | Mocked contact tests (labelled; intercepted; external requests blocked; synthetic data) | PASS | §3 |
| 37 | Real devices, WebKit, Firefox, screen readers | NOT VERIFIED | Out of scope |

## H. Performance

| # | Item | Status | Evidence |
|---|---|---|---|
| 38 | Bundle analysis script without a heavy dependency | PASS | PERFORMANCE-AND-BUNDLE-REPORT |
| 39 | Initial JS+CSS gzip unchanged (0.00 %, threshold 5 %) | PASS | same §1 |
| 40 | No cinematic or test package, Canvas or preload in the initial bundle | PASS | same §2 |
| 41 | Lighthouse, real-device and 3D performance | NOT VERIFIED | Not authorized / no 3D yet |

## I. Protection, scope and repository

| # | Item | Status | Evidence |
|---|---|---|---|
| 42 | Legacy branch and workspace unchanged (fingerprint identical) | PASS | LEGACY-AND-BACKEND-PROTECTION §1 |
| 43 | `Server/` unchanged, not started; no production contact request | PASS | §2 |
| 44 | No Vercel operation, deployment or push; remote unchanged | PASS | §3 |
| 45 | No new branch, worktree or PR; no history rewrite | PASS | §3 |
| 46 | Spec unchanged | PASS | SHA-256 identical |
| 47 | App behaviour unchanged apart from Pricing and orphan removal; 02.2 not started | PASS | Same JS/CSS hashes; no `src` change in this phase after `e245668` |
| 48 | My test servers stopped; other sessions' processes untouched | PASS | §3 |
| 49 | Local commits with targeted staging; no secrets, node_modules, dist, reports or binaries | PASS | Delivery report §Commits |

## Totals

| Status | Count |
|---|---|
| PASS | 42 |
| PARTIAL | 2 |
| FAIL | 0 |
| NOT VERIFIED | 5 |
| **Total** | **49** |
