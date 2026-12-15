# Phase 02.6 — Local Git Backup and Recovery

## 1. Before the phase

| Item | Value |
|---|---|
| Location | `C:\workspace\zero-to-backups\phase-02.6\20261215-074909\` |
| Content | Git bundle of all references, working files, repository state, `SHA256SUMS`, `RECOVERY.md` |
| Restore test | PASS: cloned into an empty directory, history and files compared |
| Earlier checkpoint (Phase 02.5 final) | verified again, 102 checksums |

## 2. During the phase

Uncommitted work was saved in `C:\workspace\zero-to-backups\phase-02.6-wip\<time>\` (patch, new files, checksums, handoff note). The app session ended once during a long test run; no work was lost. Since then the verification runs as separate, resumable stages outside the app.

## 3. Final checkpoint

| Requirement | Value |
|---|---|
| Location | `C:\workspace\zero-to-backups\phase-02.6-final\<time>\` |
| Content | Git bundle of all references, working files that Git does not track, evidence and recordings, test logs, `SHA256SUMS`, `RECOVERY.md` |
| Restore test | clone of the bundle in an empty directory: HEAD, references, `git fsck`, specification hash and file comparison |

The checkpoint is made after the last commit, so its exact path and test result cannot be part of that commit. They are recorded in its own `RECOVERY.md` and in the final message to the owner.

## 4. Recover

```powershell
git clone C:\workspace\zero-to-backups\phase-02.6-final\<time>\zero-to.bundle C:\workspace\zero-to-restored
```

The repository rules are unchanged: work on `main`, no rewriting of history, no push without separate authorization.
