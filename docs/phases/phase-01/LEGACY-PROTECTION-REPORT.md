# ZERO-TO V3 — Phase 01 Legacy Protection Report

Audit date: 2026-12-11. Evidence labels are defined in [PHASE-01-AUDIT-REPORT.md](PHASE-01-AUDIT-REPORT.md).

## 1. Protection method

- All Git inspection ran with `GIT_OPTIONAL_LOCKS=0` so that status checks do not rewrite the index.
- Remote state came from `git ls-remote` and the read-only GitHub REST API. No `fetch`, `pull`, `checkout`, `switch`, `reset`, `stash`, `clean`, `merge`, `rebase`, `commit` or `push` was run.
- A fingerprint was written to the session scratchpad, outside the repository, at the start (18:22 +02:00) and the end (18:39 +02:00) of the audit. It contains:
  - HEAD
  - every ref and its SHA (`git for-each-ref`)
  - the worktree list
  - `git status --porcelain=v1 -uall`
  - SHA-256 of `git diff`
  - SHA-256 of every untracked file (41 files at the time)
  - the mtime and size of `.git/index`
- Scratch files (fingerprints, asset table, one read-only inventory script) were written only under the session scratchpad: `C:\Users\NOOREL~1\AppData\Local\Temp\claude\s\107471152082\scratchpad\phase01\`.

## 2. Initial state of `main`

| Item | Value |
|---|---|
| Local SHA | `518bc6898e04b1297e01b6b9b53155fce294c52f` |
| Remote SHA | `518bc6898e04b1297e01b6b9b53155fce294c52f` |
| Working tree | 62 porcelain lines: 13 modified, 8 deleted, untracked redesign files and new documentation (listed in [REPOSITORY-BASELINE.md](REPOSITORY-BASELINE.md)) |
| Diff SHA-256 | `ca69e7b9e07d11efb491b66785149595cc616d1310ae18ac440652d615f23e86` |
| Index | mtime epoch 1796993770, 9,087 bytes |
| Stash | empty |
| GitHub protection | `protected: false` |

## 3. Initial state of `old-zeroto`

| Item | Value |
|---|---|
| Local SHA | `75a01185d89369e7a32775ce41647000bf38261e` |
| Remote SHA | `75a01185d89369e7a32775ce41647000bf38261e` |
| Worktree | `C:/workspace/old zeroto`, clean (only ignored `client/.vercel/`, `client/dist/`, `client/node_modules/`) |
| GitHub protection | `protected: false` |

## 4. Deployment isolation findings

### 4.1 Vercel projects

| Project | Team | Git link | Production | Evidence |
|---|---|---|---|---|
| `zero-too` (frontend; serves `https://zero-too.vercel.app/`) | `zero-tos-projects` | Linked to this repository | `518bc68`, deployed 2025-06-29 (`https://zero-re3lg70g9-zero-tos-projects.vercel.app`) | VERIFIED via GitHub deployments API; team not accessible |
| `zero-to` (API; serves `https://zero-to.vercel.app/`) | `zero-tos-projects` | Linked to this repository | `518bc68`, deployed 2025-06-29 (`https://zero-3nx3neyd0-zero-tos-projects.vercel.app`) | Same |
| `zero-to-63zy` | Unknown | Linked | One production deployment from `c1002c5` (2025-06-29) | GitHub deployments API only |
| `zeroto-eg` (`prj_gAfJf2bWFrV057MCTiIyvyzwqOia`) | `noor-eldeen-heshams-projects` | Not linked (CLI deploys) | Legacy `old-zeroto` content | Project existence VERIFIED via Vercel MCP; content mapping HISTORICAL (previous session) |

`Server/.vercel/project.json` is committed in the repository and links the server folder to `prj_FsJaCviRFtAz1f2LXkGE94sIn1OL` in `team_giZSIwbwrPjGlzP2uGjlfdrf` (IDs only, not secrets). Whether that is the `zero-to` project could not be confirmed.

### 4.2 Preview deployments created by the legacy branch

GitHub's deployments API lists 21 deployments. Eight are Preview deployments in `zero-to` and `zero-too`, created on 2026-12-11 for the four `old-zeroto` commits (`b900795`, `e0417c0`, `20e1cde`, `75a0118`), all with state `success`. Examples:

- `Preview – zero-to` at `75a0118`: `https://zero-37rvyrg4j-zero-tos-projects.vercel.app`
- `Preview – zero-too` at `75a0118`: `https://zero-6p62cixc4-zero-tos-projects.vercel.app`

Interpretation:

- **Production was not affected** (production in both projects remains at `518bc68`).
- **Previews are not isolated.** Any branch pushed to GitHub, including a future `v3-cinematic-experience`, will create previews in these inaccessible projects, including a backend preview.

### 4.3 CORS relationship

- The production API is built from `main`, whose `Server/app.js:13-17` allows only `https://zero-to.netlify.app`, `http://localhost:5173` and `https://zero-too.vercel.app`.
- `https://zeroto-eg.vercel.app` is added only on `old-zeroto`, which is not the API's production source.
- INFERRED: the legacy `zeroto-eg` contact form would be refused by CORS even if the database connection worked.

### 4.4 Live status (MEASURED NOW, passive GET only)

| URL | Result |
|---|---|
| `https://zero-too.vercel.app/` | 200; HTML matches the committed `client/index.html` (title "Zero-To", Google Fonts) |
| `https://zeroto-eg.vercel.app/` | 200 |
| `https://zero-to.vercel.app/` | 500 `{"message":"Internal Server Error"}` |
| `https://zero-to.vercel.app/Api/v1` | 500 `{"message":"Internal Server Error"}` |
| `https://zero-too.vercel.app/some/deep/link` | 404 (no SPA fallback) |
| `https://zeroto-eg.vercel.app/some/deep/link` | 404 (no SPA fallback) |

No POST request, form submission or email was sent.

## 5. Final state after the audit

| Item | Initial (18:22) | Final (18:39) | Changed |
|---|---|---|---|
| `main` local / remote | 518bc68 / 518bc68 | 518bc68 / 518bc68 | No |
| `old-zeroto` local / remote / worktree HEAD | 75a0118 / 75a0118 / 75a0118 | same | No |
| `old zeroto` worktree status | clean | clean (0 lines) | No |
| Porcelain status, diff hash, 41 untracked file hashes | recorded | identical | No |
| `.git/index` mtime and size | 1796993770, 9,087 | same | No |
| Tags, stash, worktrees | 0, 0, 2 | 0, 0, 2 | No |
| Fingerprint file SHA-256 (first 16) | `69a6eb4f3330ed3a` | `69a6eb4f3330ed3a` | No |

## 6. Change made after the audit, under explicit authorization

After the final-state capture, the owner granted a documentation exception. The only files created were the nine reports in `docs/phases/phase-01/`. They are untracked and uncommitted. The post-write verification at the end of report creation confirmed that no other path changed (see the chat summary for that run).

## 7. Confirmation

| Question | Answer |
|---|---|
| Protected branches modified | **No** |
| Source, configuration or dependency files modified | **No** |
| Specification, `AGENTS.md`, `CLAUDE.md` modified | **No** |
| Commits, branches, tags, stashes, worktrees created | **No** |
| Deployments, domains or Vercel settings modified | **No** |
| Contact requests or emails sent | **No** |
| Implementation started | **No** |
