# Phase 02.3 — Initial State and Baseline

Captured 2026-12-14 08:15 (+02:00), before any Phase 02.3 change. Raw files: `C:\workspace\zero-to-backups\phase-02.3\20261214-081525\state\`.

## 1. Repository

| Item | Value |
|---|---|
| Repository / workspace | `C:\workspace\zero-to` (`https://github.com/noorhesham9/zero-to`) |
| Branch | `main` |
| HEAD | `2ac9607db852841788950850a2cfe21e834f21f7` (matches the Phase 02.2 delivery) |
| Working tree | clean except the owner's untracked `docs.rar` (1,687,644 B, left untouched, copied to the backup, never opened) |
| Staged / unstaged changes | none |
| Local refs | `main` 2ac9607, `old-zeroto` 75a0118, `refs/codex/turn-diffs/…` b350fe6 (pre-existing tool ref, R5 of 02.2) |
| Remote-tracking refs (cached) | `origin/main` 518bc68, `origin/old-zeroto` 75a0118 |
| Worktrees | 2: `C:/workspace/zero-to` [main], `C:/workspace/old zeroto` [old-zeroto] |
| Stashes / tags | 0 / 0 |

Compared with the Phase 02.2 delivery: identical (commits 234297d, 5f80f85, 655c57a, 2ac9607 on top of e78c840). No unexpected owner changes.

## 2. Fingerprints

| Item | Value |
|---|---|
| Phase 00 Master Specification SHA-256 | `093d1c73622f673219ac7db0466c0a85f178f6198bacefe751261c4f742a7d61` |
| Accepted documentation | 72 SHA-256 values (spec, 2 decisions, 69 tracked files under `docs/phases`) in `state/docs-hashes.txt` |
| `client/package.json` | `5ef36447547458283396a01369f391e50e5552e775685fa19d625b87c7b823e4` |
| `client/package-lock.json` | `dffb48cf3993f0d6798e14f2466e6304cdb3c8c6c097a0569c702b953d617bf3` |
| Backend (`Server/` index / content hash) | `a7e57780…` / `6a9a875f…`, 0 working-tree changes |
| Legacy (`old zeroto`) | HEAD 75a0118 on `old-zeroto`; tracked tree `307b3d19…`, content `d934005d…`, listing `a3993abf…`; identical to the Phase 02.2 initial fingerprint |

## 3. Installed dependencies (verified with `npm ls --depth=0`)

react 18.3.1, react-dom 18.3.1, vite 6.4.6, typescript 5.9.3, three 0.173.0, @types/three 0.173.0, @react-three/fiber 8.18.0, @react-three/drei 9.122.0, gsap 3.15.1, zustand 5.1.0, react-router-dom 7.18.7, vitest 5.1.2, @playwright/test 1.66.0, eslint 9.39.5, @eslint/js 9.39.5, typescript-eslint 8.75.0. Node 22.20.0, npm 10.9.3. All match the reported Phase 02.2 stack. Nothing was upgraded in Phase 02.3.

## 4. Existing structure inspected

- Shell: `AppShell` layout route (persistent) with `SceneHost` (empty `#scene-host`, fixed, `pointer-events: none`, `aria-hidden`), skip link, header, `main`, footer, `RouteFocus`, `ScrollRestoration`.
- Route registry: `app/routing/routes.ts` (paths, anchors, meta); router `app/router.tsx` (one layout route, eager public routes, DEV-only specimen).
- Layers: z tokens `--z-scene 0 < --z-content 1 < --z-navigation 20 < --z-menu 30`; dialogs use the native top layer.
- Tests: Vitest (Node, 4 files, 80 tests); Playwright 1.66 (Chromium desktop + Pixel 7 on port 4317).
- Bundle gate: `scripts/analyze-bundle.mjs` with `bundle-baseline.json` (91,615 B, review threshold 5 %, hard budget 250,000 B).

## 5. Starting validation (actual, after the backup)

| Command | Result |
|---|---|
| `npm run lint` | exit 0 |
| `npm run typecheck` | exit 0 |
| `npm run test` | **first run exit 1: 79 passed, 1 failed** — `foundation-dependencies.test.ts › resolves Drei 9 through a dynamic import` timed out at 5,167 ms (Vitest default 5,000 ms) on a cold module transform. Three immediate re-runs: **80 passed** each. Diagnosed as a cold-cache timing limit, not a defect; Phase 02.3 gives that one import test an explicit 30 s timeout (assertions unchanged). |
| `npm run build` | exit 0 |
| `npm run analyze:bundle` | exit 0; entry JS `index-C9BSxqR0.js` 263.80 kB raw / **86.13 kB** gzip-9; CSS `index-DMhIFaHK.css` 24.00 kB / **5.48 kB**; JS+CSS **91.61 kB** (= baseline, 0.00 %); no dynamic chunks |
| `npx playwright test` | exit 0: **75 passed, 15 skipped, 0 failed** (37.3 s) |

These are new measurements and match the historical Phase 02.2 figures exactly.

## 6. Environment facts discovered

- Playwright's Chromium 160.0.8195.19 (headless) provides WebGL 2 ("WebGL 2.0 (OpenGL ES 3.0 Chromium)") through **SwiftShader** (software, "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))"), with `WEBGL_lose_context`. Functional rendering can be verified; GPU performance cannot.
- The desktop app's browser pane (used for one manual check) reported hardware rendering, "ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 SUPER Direct3D11)". It was hidden during that check, so the browser throttled animation frames to about 3 per second; no performance figure is taken from it.
