# Phase 02.4 — Initial State and Baseline

Captured 2026-12-14 09:23 (+02:00), before any Phase 02.4 change. Raw files: `C:\workspace\zero-to-backups\phase-02.4\20261214-092314\state\`.

## 1. Repository

| Item | Value |
|---|---|
| Workspace / branch | `C:\workspace\zero-to`, `main` |
| HEAD | `942bcb056ddf8c72bd02164e4d779a40190db728` (= accepted Phase 02.3) |
| Working tree | clean except the owner's untracked `docs.rar` (preserved, copied to the backup, never opened) |
| Staged / unstaged | none |
| Refs | `main` 942bcb0, `old-zeroto` 75a0118, pre-existing `refs/codex/turn-diffs/…` |
| Remote-tracking (cached) | `origin/main` 518bc68, `origin/old-zeroto` 75a0118 |
| Worktrees / stashes / tags | 2 / 0 / 0 |
| Master Specification | SHA-256 `093d1c73622f673219ac7db0466c0a85f178f6198bacefe751261c4f742a7d61` |
| Documentation hashes | 74 (spec, 2 decisions, 71 tracked docs outside `evidence/`) |
| Manifests | `package.json` `5ef36447…`, `package-lock.json` `dffb48cf…` |
| Backend `Server/` | index `a7e57780…`, content `6a9a875f…`, 0 changes |
| Legacy workspace | HEAD 75a0118 on `old-zeroto`; fingerprint identical to Phase 02.3's |

No unexpected owner changes.

## 2. Installed stack (`npm ls --depth=0`, unchanged in this phase)

react / react-dom 18.3.1 · vite 6.4.6 · typescript 5.9.3 · three 0.173.0 · @react-three/fiber 8.18.0 · @react-three/drei 9.122.0 · **gsap 3.15.1** (includes ScrollTrigger and Flip in the package; Standard License accepted by the owner) · zustand 5.1.0 · react-router-dom 7.18.7 · vitest 5.1.2 · @playwright/test 1.66.0 · eslint 9.39.5 · typescript-eslint 8.75.0. Node 22.20.0, npm 10.9.3.

## 3. Existing architecture inspected

Scene Director (`experience/scenes/SceneDirector.ts`: generation tokens, AbortSignal, scopes, suspend/resume), renderer runtime (one R3F root, `demand` loop, `always` only for continuous scenes, `never` when hidden or lost), camera foundation, ResourceScope ownership, SceneHost activation policy, render and diagnostics labs, Playwright projects on 4317 / 4318 / 4319, bundle gate (`scripts/bundle-baseline.json`).

## 4. Starting validation (actual, after the backup)

| Command | Result |
|---|---|
| `npm ls` | exit 0 |
| `npm run lint` · `typecheck` · `build` | exit 0 |
| `npm run test` | **132 passed** |
| `npm run analyze:bundle` | exit 0; JS+CSS **93.56 kB** gzip-9 (JS 88.03, CSS 5.53); renderer chunk **162.41 kB**; one three.js copy |
| `npx playwright test` | **112 passed, 15 skipped, 0 failed** (1.0 min), including every Phase 02.3 Scene Director, context-loss, GPU-disposal and persistence test |

All identical to the reported Phase 02.3 results.

## 5. Baseline file

`scripts/bundle-baseline.json` still named the Phase 02.2 value (91,615 B). Because the owner explicitly accepted **93.56 kB** (93,556 B), it was set to 93,556 B with a `history` entry quoting that acceptance. This records an owner decision; it is not an automatic rebase. The 5 % review threshold and the 250 kB hard budget are unchanged.
