# Backup and recovery

## Before the integration

`C:\workspace\zero-to-backups\creative-integration\20261226-045056-pre\`, with `RECOVERY.md` and `SHA256SUMS` inside.

| Saved | Checked |
|---|---|
| Complete Git history, all branches | Bundle verified, cloned, `git fsck` clean, `main` is `ec38a41` |
| V24 and V25 of the prototype, never committed before | As the tag `recovery/engine-02-v25` in a bundle, and as a tar; the tar restored identically |
| Untracked owner files in the main workspace (`astra/`, `.claude/`, `scene-00`) | Restored and compared; only `node_modules` left out |
| Prototype tools, earlier local copies, status, patches | Extracted |
| List of the original media | Files stay in `C:\workspace\zero-to assets` |

## After the integration

A second backup, `C:\workspace\zero-to-backups\creative-integration\<time>-final\`, is made after the push, because it contains the final commit. Its receipt records the final hashes.

## Local Git recovery points

These tags exist only on the owner's computer and were not pushed.

| Tag | Points to |
|---|---|
| `recovery/pre-creative-integration-main` | `main` before the integration, `ec38a41` |
| `recovery/engine-02-v25` | The complete V25 prototype |

## Going back

    git revert <integration commit>        # keeps history; never reset or force-push
    git show recovery/engine-02-v25:client/engine-v8/route.js   # read a prototype file

The prototype worktree, the Astra folder, earlier backups and the legacy workspace were not changed or cleaned.
