# Phase 02.5 — Initial State and Baseline

Captured 2026-12-14 21:11 (+02:00) before any change; raw files in the pre-phase backup `C:\workspace\zero-to-backups\phase-02.5\20261214-211143\state\`.

## 1. Repository

| Item | Value |
|---|---|
| Repository / workspace | `C:\workspace\zero-to`, remote `github.com/noorhesham9/zero-to` |
| Branch | `main` |
| HEAD | `07ffd84f7a6a89642500edc06ecbbdddac827e4b` (expected 07ffd84 — matches) |
| Parents | `eb32f28…` → `76b0230…` (Phase 02.4A) |
| Working tree | clean except the owner's untracked `docs.rar` (preserved, never staged) |
| Staged / unstaged | none |
| Local refs | `main` 07ffd84, `old-zeroto` 75a0118; one tool-generated `refs/codex/turn-diffs/…` checkpoint ref (pre-existing, left untouched) |
| Remote-tracking | `origin/main` 518bc68…, `origin/old-zeroto` 75a0118 |
| Worktrees | 2: `C:/workspace/zero-to` [main], `C:/workspace/old zeroto` [old-zeroto] (both pre-existing) |
| Master Specification SHA-256 | `093d1c73622f673219ac7db0466c0a85f178f6198bacefe751261c4f742a7d61` (expected — matches) |
| `client/package.json` / lockfile | `5ef36447…` / `dffb48cf…` |
| `client/scripts/bundle-baseline.json` | `39fb67ff…` (accepted 93.56 kB baseline) |

## 2. Dependencies (`npm ls --depth=0`, unchanged during the phase)

React 18.3.1 · React DOM 18.3.1 · Vite 6.4.6 · TypeScript 5.9.3 · three 0.173.0 · @react-three/fiber 8.18.0 · @react-three/drei 9.122.0 · GSAP 3.15.1 · Zustand 5.1.0 · React Router DOM 7.18.7 · Vitest 5.1.2 · Playwright 1.66.0 · ESLint 9.39.5 · typescript-eslint 8.75.0. No dependency was added, removed or upgraded in Phase 02.5 (manifest and lockfile hashes identical at the end).

Loaders used from the installed three 0.173.0: `GLTFLoader`, `KTX2Loader` (+ Basis transcoder in `examples/jsm/libs/basis`), `RGBELoader`, `PMREMGenerator`. No Draco or Meshopt decoder.

## 3. Starting validation (existing scripts, before implementation)

| Command | Exit | Result |
|---|---|---|
| `npm run lint` | 0 | clean |
| `npm run typecheck` | 0 | clean |
| `npm test` (Vitest) | 0 | **236 passed**, 11 files |
| `npm run build` | 0 | built |
| `npm run analyze:bundle` | 0 | initial JS 88.12 kB + CSS 5.57 kB = **93.69 kB** gzip-9 (+0.14 % vs 93.56 kB accepted); renderer chunk 162.98 kB gzip-9; 1 three.js copy |
| `npx playwright test` | 1 | **178 passed, 1 failed, 15 skipped** |
| `npm ls` | 0 | tree valid |

The single starting failure was `motion/hold.spec.js:57` "real timing (1.6 s) › early release reverses from the current progress in every mode" (a wall-clock-sensitive Phase 02.4 test). It is pre-existing: it occurred before any Phase 02.5 change. Historical expectation was 179 passed / 15 skipped: the difference is that test.

## 4. Existing architecture inspected

Shared canvas and renderer (`RendererRuntime.tsx`), Scene Registry and Director (`scenes/`), resource ownership (`resources/ResourceScope.ts`, the ledger), unified motion scheduling (GSAP ticker driving one scheduler; renderer invalidation), Hold State Machine, Hybrid Composition controller, context-loss handling and the Phase 02.4A readable fallback, diagnostics laboratories under `/__motion-lab` and `/__render-lab` (DEV / diagnostics build only).

## 5. Protected fingerprints (start)

- Backend (`Server/`): tracked index hash `a7e57780…`, tracked content hash `6a9a875f…`, 0 changes.
- Legacy (`C:\workspace\old zeroto`): HEAD 75a0118 on `old-zeroto`; tracked tree `307b3d19…`; tracked content `d934005d…`; non-node_modules listing `a3993abf…`.

End-of-phase comparison: LEGACY-BACKEND-PROTECTION-AND-REMAINING-RISKS.md.
