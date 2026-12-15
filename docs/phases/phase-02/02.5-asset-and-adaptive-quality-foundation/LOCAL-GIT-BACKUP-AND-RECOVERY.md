# Phase 02.5 — Local Git Backup and Recovery

## 1. Pre-phase backup (created and verified before any change)

Location: `C:\workspace\zero-to-backups\phase-02.5\20261214-211143\` (new; every earlier backup folder untouched: phase-02.0 … phase-02.4A-final).

| Content | Detail |
|---|---|
| `bundle/zero-to-main-and-legacy.bundle` | self-contained: `refs/heads/main` 07ffd84…, `refs/heads/old-zeroto` 75a0118… (read-only legacy objects), `refs/remotes/origin/main` 518bc68…, `refs/remotes/origin/old-zeroto` 75a0118…; 161,036,835 B |
| `files/docs.rar` | the owner's untracked archive, byte copy (not opened) |
| `state/` | initial state, backend and legacy fingerprints, reference-pack check, restore log |
| `RECOVERY.md`, `SHA256SUMS` | instructions and checksums |

Bundle SHA-256: `003b3b2bb19f3b0b4470169a6bb30bf02cc13b8b85bef5ab52e527c5db088a49`. The working tree had no tracked changes, so no patch was needed. The git-ignored creative-reference pack (21 files) was confirmed present locally and preserved in `C:\workspace\zero-to-backups\phase-02.0\20261211-204223\untracked\ZERO-TO-V3-PHASE-00-AGENT-PACK\` (21 files).

## 2. Restoration test (actual)

Independent clone in the session scratch directory, from the bundle only (no remote fetch); protected workspaces untouched:

- `git bundle verify` OK; `sha256sum -c SHA256SUMS` all OK
- restored `main` `07ffd84f7a6a89642500edc06ecbbdddac827e4b`, parent `eb32f2868e0da4e94add9c7f6e2ef3994c3b1210`, `old-zeroto` `75a01185d89369e7a32775ce41647000bf38261e`, 45 commits; `git fsck` OK
- specification blob `093d1c73…`; manifests `5ef36447…` / `dffb48cf…`; rendering sources, 11 unit and 31 e2e test files; 02.3 (19), 02.4 (24) and 02.4A (5) report files present
- restored tree identical to the active HEAD

**Result: restoration verified.** Implementation started only after this.

## 3. Recovery instructions

    cd C:\workspace\zero-to-backups\phase-02.5\20261214-211143
    sha256sum -c SHA256SUMS
    git clone --no-checkout bundle/zero-to-main-and-legacy.bundle <scratch>\restored
    cd <scratch>\restored && git checkout -B main 07ffd84f7a6a89642500edc06ecbbdddac827e4b && git fsck
    git fetch <backup>\bundle\zero-to-main-and-legacy.bundle refs/heads/old-zeroto:refs/heads/old-zeroto

Never restore into either protected workspace without the owner's instruction.

## 4. Final checkpoint (after the delivery commits)

Required: `C:\workspace\zero-to-backups\phase-02.5-final\<timestamp>\` with a bundle containing the delivered HEAD, checksums, manifest and an independent restore test. It is created **after** the commits, so its result is recorded outside the repository (in the checkpoint folder and the final chat report) to avoid a self-referential commit. The pre-phase backup is kept unchanged.
