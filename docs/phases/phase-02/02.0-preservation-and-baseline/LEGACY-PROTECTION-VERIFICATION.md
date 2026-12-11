# Phase 02.0 — Legacy protection verification

All checks were read-only (`GIT_OPTIONAL_LOCKS=0`, `git -C`, `sha256sum`, `find`). Nothing was written into `C:\workspace\old zeroto`. The `old-zeroto` branch was not checked out, merged, reset, rebased, committed to, pushed or deleted. No Vercel, DNS, domain or environment-variable operation took place.

## 1. Fingerprint: before and after

The same function was run at the start (`legacy-initial.txt`) and after the local commits (`legacy-final.txt`). The two outputs were compared with `diff`, which reported **no difference**.

| Check | Initial | Final | Result |
|---|---|---|---|
| Legacy HEAD | `75a01185d89369e7a32775ce41647000bf38261e` | `75a01185d89369e7a32775ce41647000bf38261e` | Unchanged |
| Branch checked out in the legacy worktree | `old-zeroto` | `old-zeroto` | Unchanged |
| Status incl. ignored (`status --porcelain -uall --ignored`) | Clean; ignored `client/dist/*`, `client/.vercel/project.json`, `client/node_modules/` | Identical | Unchanged |
| `git ls-files -s` hash | `307b3d19…7257` | `307b3d19…7257` | Unchanged |
| Tracked-file content hash | `d934005d…5292` | `d934005d…5292` | Unchanged |
| File listing (path, size, mtime) hash, excluding `node_modules` | `a3993abf…f3e5` | `a3993abf…f3e5` | Unchanged (no file written, added or touched) |
| Local ref `refs/heads/old-zeroto` | `75a0118…` | `75a0118…` | Unchanged |
| Remote `refs/heads/old-zeroto` (`git ls-remote`) | `75a0118…` | `75a0118…` | Unchanged |

## 2. Legacy website

`https://zeroto-eg.vercel.app/` was not requested, redeployed or reconfigured during Phase 02.0. Its hosting project lives in an account this phase was told not to inspect.

## 3. Isolation of Phase 02.0 work

- The backup sits in `C:\workspace\zero-to-backups\`, outside both workspaces.
- The restoration tests ran in the session scratchpad, a separate temporary directory, using a bare object store fetched from the bundle. No `git worktree add` was run, and no branch was created in either repository.
- The `old-zeroto` history is included read-only inside the backup bundle, which was created by `git bundle create --all` from the main repository. That command does not modify refs.

**Result: PASS.** The legacy branch, workspace and site are unchanged.
