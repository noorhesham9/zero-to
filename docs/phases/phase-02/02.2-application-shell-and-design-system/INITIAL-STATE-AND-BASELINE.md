# Phase 02.2 — Initial State and Baseline

Captured 2026-12-11 23:42 (+02:00), before any Phase 02.2 change, read-only.

## Repository

| Item | Value |
|---|---|
| Working copy | `C:\workspace\zero-to`, branch `main` |
| HEAD | `e78c8406253c84c61f3c9a4263a27b40428ae0cf` (docs: record Phase 02.0 acceptance, pricing decision and Phase 02.1 reports) |
| Working tree | clean; stash empty |
| Remote `origin/main` (ls-remote) | `518bc6898e04b1297e01b6b9b53155fce294c52f` (local commits since Phase 02.0 never pushed) |
| Remote `old-zeroto` (ls-remote) | `75a01185d89369e7a32775ce41647000bf38261e` |
| Worktrees | 2: `C:/workspace/zero-to` (main), `C:/workspace/old zeroto` (old-zeroto, frozen) |
| Other refs | one pre-existing tool checkpoint ref `refs/codex/turn-diffs/…` (`b350fe6`), not created or touched by this phase |
| Node / npm | v22.20.0 / 10.9.3 |

### Protected-file hashes (SHA-256)

| File | Hash |
|---|---|
| `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md` | `093d1c73622f673219ac7db0466c0a85f178f6198bacefe751261c4f742a7d61` |
| `AGENTS.md` | `20575ca96062f32669fcce28f1336c0164ec55dced7c43cc0cce5683807250cb` |
| `CLAUDE.md` | `336cc4fbf19beaada7ccf9986414fa91851a8d7a07dfb3ccbe800a69eed0ab49` |
| `docs/decisions/2026-12-11-PRICING-SCOPE-DECISION.md` | `8fc8ec7ec90eda8f437334cc1a705544fbf6f87c9b4901dd78e5660548777786` |
| `docs/decisions/2026-12-11-REPOSITORY-STRATEGY-AMENDMENT.md` | `c06a4d41a818851a1a2ffc022f2b90830380db2061ae8f9611603ee21fa48abe` |
| 34 historical Phase 01 / 02.0 / 02.1 reports | individual hashes recorded in the session baseline; re-verified at the end (see LEGACY-AND-BACKEND-PROTECTION.md) |
| `client/package.json` | `c6b4495d…a4e4a4` |
| `client/package-lock.json` | `e523aeea…a90b` |

Backend and legacy fingerprints are in [LEGACY-AND-BACKEND-PROTECTION.md](LEGACY-AND-BACKEND-PROTECTION.md).

## Backup taken before changes

`C:\workspace\zero-to-backups\phase-02.2\20261211-234329\` (outside Git):
- `bundle/main-518bc68..e78c840.bundle`, verified with `git bundle verify`;
- `files/client/package.json` and `package-lock.json`;
- `state/` (refs, status, hashes), `RECOVERY.md`, `SHA256SUMS` (checked OK);
- restore test: cloning the bundle reproduced tree `4c289324…`, identical to HEAD.

## Starting dependency versions (installed)

react 18.3.1 · react-dom 18.3.1 · react-router-dom 7.18.7 · vite 6.4.6 · typescript 5.9.3 · vitest 5.1.2 · @playwright/test 1.66.0 · eslint 9.17.0 · @eslint/js 9.17.0 · eslint-plugin-react 7.37.3 · eslint-plugin-react-hooks 5.1.0 · eslint-plugin-react-refresh 0.4.16 · globals 15.14.0 · three 0.173.0 · @react-three/fiber 8.18.0 · @react-three/drei 9.122.0 · gsap 3.15.1 · zustand 5.1.0 · @vitejs/plugin-react 4.3.4.

## Original application structure (before 02.2)

A single page: `src/main.jsx` → `src/App.jsx` composing `components/{header,home,LatestProjects,aboutUs,OurPhilosophy,Servecies,contactUS,footer}`, one global `src/index.css`, no router in use (react-router-dom installed but unused), campaign data in `components/LatestProjects/projects.js`.

## Baseline results (same commands as Phase 02.1)

| Command | Result |
|---|---|
| `npm run build` | exit 0 — `index-DuSL_EqC.js` 155.08 kB (50.21 kB gzip), CSS 8.93 kB (2.99 kB gzip) |
| `npm run lint` | exit 0 |
| `npm run typecheck` | exit 0 |
| `npm run test` | 14 passed |
| `npm run analyze:bundle` | exit 0 — initial JS+CSS 53.13 kB gzip-9; packages react, react-dom, scheduler; change 0.00 % |
| `npm run test:e2e` | 32 passed, 2 skipped (desktop + mobile Chromium) |
| `npm audit` | 2 low (`@eslint/plugin-kit` < 0.3.4 via eslint 9.17.0) |

## Pre-existing environment conditions

- Two obsolete ZERO-TO `vite preview` processes from earlier sessions (ports 4173 and 5173) were holding files in `client/node_modules`, which is why Phase 02.1 could not run `npm ci` in place (02.1 checklist item 25, PARTIAL). They were identified and stopped in 02.2A — see [TOOLING-HARDENING-REPORT.md](TOOLING-HARDENING-REPORT.md).
