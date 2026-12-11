# Phase 02.1 — Legacy and backend protection

Final verification was run on 2026-12-11 after all work, before the documentation commit. All Git reads used `GIT_OPTIONAL_LOCKS=0`.

## 1. Legacy (`old-zeroto`, `C:\workspace\old zeroto`)

The fingerprint function from Phase 02.0 was run before and after this phase. It covers:

- the HEAD and branch;
- `git status --porcelain --ignored`;
- the hash of `git ls-files -s`;
- the content hash of all tracked files;
- the hash of the path, size and modification time of every file outside `.git` and `node_modules`.

| Check | Result |
|---|---|
| `diff legacy-initial.txt legacy-final.txt` | **Empty: identical** |
| Legacy HEAD | `75a01185d89369e7a32775ce41647000bf38261e` (`old-zeroto`) |
| Remote `old-zeroto` (`git ls-remote`) | `75a01185…` (unchanged) |
| Commands run in the legacy workspace | Read-only Git and `find` only. No install, build or edit. |
| `zeroto-eg.vercel.app` | Not contacted, not changed |

## 2. Backend (`Server/`)

| Check | Start | End |
|---|---|---|
| `git ls-files -s Server` SHA-256 | `a7e57780909eb3d5…` | `a7e57780909eb3d5…` |
| Content hash of tracked `Server` files | `6a9a875f25702e47…` | `6a9a875f25702e47…` |
| `git status --porcelain -- Server` | clean | clean |
| `Server/package.json` / `package-lock.json` | `eba31703…` / `494e1075…` | identical |

- The backend was not started.
- No database was contacted.
- The HTTP 500 was **not** investigated or fixed (out of scope).
- **No request was sent to the production Contact API, and no email was sent.** Every contact test was answered inside the browser by `page.route()`, and every other external request was aborted (`AUTOMATED-TESTING-FOUNDATION.md` §3).

## 3. Deployment and remote

| Check | Result |
|---|---|
| Vercel CLI / MCP / integrations / domains / DNS / env vars | Not used, not installed, not changed |
| Deployments | None |
| `git push` | None. `ls-remote` `main` = `518bc6898e04…` (unchanged) |
| Branches / worktrees / stash | Unchanged: `main`, `old-zeroto`; 2 worktrees; 0 stash entries. No branch, worktree or PR created. |
| History | No amend, rebase, reset or force. Commits were added on top of `301cf6f`. |
| Spec `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md` | SHA-256 `093d1c73622f6732…`, unchanged |
| Other sessions' processes | Preview servers PID 26100 (port 4173) and PID 39576 (port 5173) and their esbuild services were **not** stopped or modified. They blocked the in-place `npm ci` (see `PACKAGE-MANAGER-AND-REPRODUCIBILITY.md`). |
| My test servers | Started and stopped by Playwright on port 4317; no listener remains |
