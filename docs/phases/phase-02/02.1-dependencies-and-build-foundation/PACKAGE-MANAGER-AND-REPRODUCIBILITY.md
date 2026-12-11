# Phase 02.1 — Package manager and reproducibility

## 1. Decision

| Item | Value |
|---|---|
| Package manager | **npm** (only) |
| Lockfile | `client/package-lock.json`, lockfileVersion 3, the single source of truth |
| Removed | `client/yarn.lock`, which disagreed with the npm lockfile. Archived in the backup; recoverable from Git `301cf6f`. |
| `packageManager` field | `npm@10.9.3` (informational; Corepack is not required) |
| `engines` | `node ^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0`, `npm >=10` (see `TYPESCRIPT-AND-BUILD-CONFIGURATION.md` §4) |
| Tested with | Node v22.20.0, npm 10.9.3 (Windows 11) |
| New dependency specifiers | **Exact** (`three` `0.173.0`, `gsap` `3.15.1`, `vitest` `5.1.2`, …) via `npm install --save-exact`. The pre-existing caret ranges of retained packages were not changed. Their exact versions are fixed by the lockfile. |
| Global changes | None. No global npm packages and no npm config changes. The Playwright Chromium browser is in the per-user cache `%LOCALAPPDATA%\ms-playwright\chromium-1259` (and `chromium_headless_shell-1259`, `ffmpeg-1013`), outside the repository. |
| Backend lockfiles | `Server/package.json` and `Server/package-lock.json` are unchanged (SHA-256 `eba31703…` / `494e1075…`, same as at the start) |

## 2. Reproducible install (`npm ci`)

**First attempt, in the workspace: failed with `EPERM`.** `npm ci` deletes `node_modules` first. It could not unlink `node_modules\@esbuild\win32-x64\esbuild.exe` because two pre-existing processes had that executable open:

| PID | Process | Parent | Started |
|---|---|---|---|
| 13576 | esbuild service | PID 26100: `vite preview --outDir …\zero-to-visual-qa\before --port 4173` | 14:46 |
| 23196 | esbuild service | PID 39576: `vite preview --host 127.0.0.1 --port 5173` | 14:51 |

Both processes predate Phase 02.1 (started 22:11). They belong to an earlier visual-QA session. As instructed, **they were not stopped or modified**.

**Recovery.** The aborted `npm ci` had left `node_modules` partly removed. `npm install` restored it from the unchanged lockfile:

- the lockfile SHA-256 was verified identical before and after;
- `npm ls --depth=0` exits 0;
- the esbuild binary was not replaced, because its version did not change.

**Reproducibility proof, in an isolated clean directory.** I copied `package.json` and `package-lock.json` to an empty scratch folder and ran `npm ci`:

| Check | Result |
|---|---|
| `npm ci --no-audit --no-fund` | **exit 0**, "added 354 packages in 11s" |
| Lockfile after `npm ci` | Unchanged (SHA-256 check OK) |
| Full resolved tree, clean copy vs workspace | 851 `name@version` entries each, **identical** (compared from `npm ls --all --json`) |

Recommendation: before the next in-place `npm ci`, the owner should close the two old preview servers (ports 4173 and 5173).

## 3. Dependency-tree validation

| Check | Result |
|---|---|
| `npm ls --depth=0` | exit 0 |
| Peer conflicts | None. Only optional peers are unmet (expo, react-native, immer). |
| React copies | 1 (`react@18.3.1`, `react-dom@18.3.1`) |
| three | 0.173.0 for the app, R3F and Drei. One intentional nested `three@0.170.0` under `stats-gl` (see the compatibility report §3). |
| Intentional duplicates | zustand 3.7.2 / 4.5.7 / 5.1.0; scheduler 0.21.0 / 0.23.2; three 0.170.0 (stats-gl) |
| `--force`, `--legacy-peer-deps`, `overrides` | Not used |
