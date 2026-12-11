# Phase 02.2A — Tooling Hardening Report

Committed separately as `234297d chore: harden frontend lint and reproducible installation`.

## 1. Obsolete process identification and shutdown

Only processes proven to be stale ZERO-TO preview servers were stopped. Identity was checked (command line, working directory, port, parent, start time, served bundle) and re-checked immediately before stopping each by exact PID with `Stop-Process -Id`. No name-based or wildcard kill was used.

| PID | Port | Command line | Started | Parent | Served | Child | Action |
|---|---|---|---|---|---|---|---|
| 26100 | 4173 | `node … vite preview --outDir …\zero-to-visual-qa\before` (ZERO-TO client vite) | 2026-12-11 14:46 | dead (no live parent) | `index-sY8-MY4c.js` (old visual-QA build) | esbuild 13576 | stopped, child stopped |
| 39576 | 5173 | `node … vite preview` in `C:\workspace\zero-to\client` | 2026-12-11 14:51 | dead | `index-DuSL_EqC.js` (Phase 02.0 build) | esbuild 23196 | stopped, child stopped |

Their console hosts (37604, 23700) exited by themselves. No other Node process, no process belonging to `old zeroto`, other projects or an active owner session was touched.

## 2. In-place `npm ci`

| Run | When | Result |
|---|---|---|
| 1 | after the stale processes were stopped, before any dependency change | exit 0; lockfile unchanged; `npm ls` exit 0 |
| 2 | after the ESLint update | exit 0; lockfile unchanged by `npm ci`; `npm ls` exit 0 |
| 3 | final validation (see AUTOMATED-REGRESSION-TESTING.md §5) | exit 0 |

Phase 02.1 PARTIAL item 25 (in-place clean install) is therefore resolved.

## 3. ESLint update (within 9.x)

| Package | Before | After |
|---|---|---|
| eslint | 9.17.0 | 9.39.5 (`^9.39.5`) |
| @eslint/js | 9.17.0 | 9.39.5 (`^9.39.5`) |
| @eslint/plugin-kit (transitive) | < 0.3.4 (vulnerable range) | 0.4.1 |

ESLint 10 was not adopted (owner decision: stay on 9.x).

## 4. TypeScript ESLint

- Added `typescript-eslint` 8.75.0 (MIT). Peer ranges: eslint `^8.57 || ^9 || ^10`, typescript `>=4.8.4 <6.1` — compatible with eslint 9.39.5 and typescript 5.9.3.
- `client/eslint.config.js`: the recommended TS config is scoped to `**/*.{ts,tsx,mts,cts}`; a TS/TSX block adds browser globals, the React, hooks and refresh plugins, `react/prop-types` off (types replace it) and `@typescript-eslint/no-unused-vars` with `^_` ignore patterns; an e2e block covers `tests/e2e/**` and `playwright.config.js` with Node and browser globals.
- **Negative control:** a temporary `src/__lint_probe__/negative-control.tsx` with an unused variable, an explicit `any` and a conditional hook produced exactly 3 errors (`@typescript-eslint/no-unused-vars`, `@typescript-eslint/no-explicit-any`, `react-hooks/rules-of-hooks`). The file was then deleted. TS linting is therefore active, not just configured.
- At the end of Phase 02.2, `npm run lint` checks every JS, JSX, TS and TSX file in `client/` (0 errors, 0 warnings).

## 5. Security advisories

| | Before | After |
|---|---|---|
| `npm audit` | 2 low: GHSA-xffm-g5w8-qvg7 (`@eslint/plugin-kit` < 0.3.4, ReDoS in ConfigCommentParser), reached through eslint 9.10–9.26 | **found 0 vulnerabilities** |

`npm audit fix --force` was not used.

## 6. Lockfile

`client/package-lock.json`: `e523aeea…` → `dffb48cf3993f0d6798e14f2466e6304cdb3c8c6c097a0569c702b953d617bf3` (changes from the ESLint/TS-ESLint update only). It was unchanged by the rest of Phase 02.2: React Router was already installed (7.18.7), and no further package was added.
