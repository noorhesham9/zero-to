# Phase 02.2 — Legacy and Backend Protection

All checks below are read-only. Final values were captured on 2026-12-12 after the code changes and before the documentation commit. They were re-checked after the commits (see PHASE-02.2-DELIVERY-REPORT.md §6).

## 1. old-zeroto (frozen)

| Check | Initial | Final |
|---|---|---|
| Branch / HEAD (`C:\workspace\old zeroto`) | old-zeroto / `75a01185d89369e7a32775ce41647000bf38261e` | identical |
| Status (incl. ignored, node_modules collapsed) | 31 ignored entries (`client/dist/*`, `client/.vercel/project.json`, `client/node_modules/`) | identical |
| Tracked index hash (`git ls-files -s \| sha256sum`) | `307b3d19a9b5646a8c17bd0899269fc68720ca3dadb3fa22049d156697027257` | identical |
| Tracked content hash | `d934005d9b86d82b2b987cf3797b002129c8de70fb2600101b97a70c8e715292` | identical |
| File listing hash (path, size, mtime; excluding node_modules) | `a3993abf1cd90d6e5775b33f9b83ecb185bc8873fcb89a08ce4939bbe281e3f5` | identical |
| Remote `refs/heads/old-zeroto` (ls-remote) | `75a0118…` | identical |

`diff legacy-initial.txt legacy-final.txt` reported no difference. These values also equal the Phase 02.1 final fingerprints. No process in the legacy workspace was touched.

## 2. Backend (`Server/`)

| Check | Initial | Final |
|---|---|---|
| `git ls-files -s Server \| sha256sum` | `a7e57780909eb3d5a061e74d3b526048d856a96c9f5b4d020e790cdeb4408fc0` | identical |
| Tracked content hash | `6a9a875f25702e478b0cebcebb84ba2886cacee78d9ad9656cca77c56b3b89d7` | identical |
| `Server/package.json` | `eba317032b7d67ed6812d71fe9d15c824ab627937dce1a818ef8ec603167c3d1` | identical |
| `Server/package-lock.json` | `494e10751d6cefe7dcd4622107ba644e94b306f524f64664fe18b907a7190fec` | identical |
| `git status --porcelain Server` | empty | empty |

The contact endpoint is unchanged and was never called. Tests intercept it in the browser.

## 3. Specification and history

- `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md`: `093d1c73…7d61` (unchanged, byte for byte).
- `AGENTS.md`, `CLAUDE.md` and both decision records: unchanged (hashes in INITIAL-STATE-AND-BASELINE.md).
- 34 historical Phase 01, 02.0 and 02.1 reports: `sha256sum -c` all OK. The only historical files changed are the roadmap (02.1 → accepted with conditions, 02.2 → delivered, as required), plus the new `PHASE-02.1-OWNER-ACCEPTANCE.md`.

## 4. Git, GitHub and deployment

| Check | Result |
|---|---|
| `git ls-remote origin` | `main` = `518bc68…`, `old-zeroto` = `75a0118…`: unchanged, **nothing pushed** |
| Branches | `main`, `old-zeroto` only; no new branch |
| Worktrees | the same two; none added |
| Stash | empty |
| History rewrite / amend / force | none |
| Vercel, domains, DNS, env variables, deployments | **no operation**. No Vercel tool or CLI was used; no `vercel.json` was created |
| Production sites (`zero-too.vercel.app`, `zero-to.vercel.app`, `zeroto-eg.vercel.app`) | not touched |
