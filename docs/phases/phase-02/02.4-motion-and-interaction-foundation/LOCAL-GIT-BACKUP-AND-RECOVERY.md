# Phase 02.4 — Local Git Backup and Recovery

## 1. Pre-phase backup (verified before any change)

Location: `C:\workspace\zero-to-backups\phase-02.4\20261214-092314\` (new; earlier backups untouched).

| File | Content |
|---|---|
| `bundle/zero-to-main-and-legacy.bundle` | self-contained: `refs/heads/main` 942bcb0…, `refs/heads/old-zeroto` 75a0118… (read-only legacy objects), `refs/remotes/origin/main` 518bc68…, `refs/remotes/origin/old-zeroto` 75a0118…; no tags exist |
| `files/client/` | `package.json`, `package-lock.json` |
| `files/untracked/docs.rar` | the owner's untracked archive, copied byte-for-byte (not opened) |
| `state/` | initial state, legacy/backend fingerprints, 74 documentation hashes, manifest hashes, versions, reference-pack SHA-256 list, restore log |
| `MANIFEST.txt` | file inventory with sizes |
| `RECOVERY.md`, `SHA256SUMS` | instructions and checksums |

Bundle SHA-256: `b707a824d82f52db99b7834c6a03a5f6ae79d43404b81496e62c9f132b63b1b6`. It is byte-identical to the Phase 02.3 final checkpoint bundle, as expected: the same four refs at the same commits produce the same bundle. The creative-reference pack (`ZERO-TO-V3-PHASE-00-AGENT-PACK`, git-ignored) is referenced by its SHA-256 list, verified identical to the full copy in the Phase 02.0 backup.

## 2. Restoration test (actual)

Independent scratch directory (`%TEMP%\claude\…\scratchpad\p024\restore-pre\`), no remote fetch, protected workspaces untouched (worktrees still 2):

- `git bundle verify`: okay; `sha256sum -c SHA256SUMS`: all OK
- restored `main` 942bcb056ddf8c72bd02164e4d779a40190db728, `old-zeroto` 75a01185d89369e7a32775ce41647000bf38261e; 35 commits; `git fsck` OK
- specification blob `093d1c73…`; 17 rendering source files; 8 unit and 17 e2e test files; manifest blobs `5ef36447…` / `dffb48cf…`; 120 tracked documentation files
- `git ls-files -s` identical to the active HEAD index; `docs.rar` copy identical (`cmp`)

**Result: restoration verified.** Implementation started only after this.

## 3. Independent re-check of the Phase 02.3 final checkpoint

`C:\workspace\zero-to-backups\phase-02.3-final\20261214-090229\`: `sha256sum -c SHA256SUMS` all OK, bundle SHA-256 `b707a824d82f52db99b7834c6a03a5f6ae79d43404b81496e62c9f132b63b1b6`, an independent clone resolves `main` to 942bcb0. This is the later evidence recorded in `PHASE-02.3-OWNER-ACCEPTANCE.md` (consolidated 120/1/0/7).

## 4. Recovery instructions

    cd C:\workspace\zero-to-backups\phase-02.4\20261214-092314
    sha256sum -c SHA256SUMS
    git clone --branch main bundle/zero-to-main-and-legacy.bundle <scratch>\restored
    git -C <scratch>\restored fetch <this folder>\bundle\zero-to-main-and-legacy.bundle refs/heads/old-zeroto:refs/heads/old-zeroto

Never restore into either protected workspace without the owner's instruction.

## 5. Final checkpoint

After the Phase 02.4 commits a second, separate checkpoint is created at `C:\workspace\zero-to-backups\phase-02.4-final\<timestamp>\` (self-contained bundle with the delivered HEAD, manifests, raw evidence including the recordings, final fingerprints, restore log), restore-verified in a scratch directory, and its checksum and result are reported in the final chat report (outside the repository, so no commit refers to its own hash). No earlier backup is deleted.
