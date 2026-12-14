# Phase 02.3 — Local Git Backup and Recovery

## 1. Pre-phase backup (created and verified before any change)

Location: `C:\workspace\zero-to-backups\phase-02.3\20261214-081525\` (new, unique; the 02.0, 02.1 and 02.2 backups were not touched). Size: 153 MB, almost all of it the bundle.

| File | Content | SHA-256 |
|---|---|---|
| `bundle/zero-to-main-and-legacy.bundle` | **self-contained** Git bundle (no prerequisites): `refs/heads/main` 2ac9607db852841788950850a2cfe21e834f21f7, `refs/heads/old-zeroto` 75a01185d89369e7a32775ce41647000bf38261e (read-only legacy objects), `refs/remotes/origin/main` 518bc6898e04b1297e01b6b9b53155fce294c52f, `refs/remotes/origin/old-zeroto` 75a0118…; no tags exist | `5341cf1675181fbebf3454a8231c4baa38ca451f8ea3dc4247751f6c60c6248f` |
| `files/client/package.json`, `package-lock.json` | manifests at 2ac9607 | `5ef36447…`, `dffb48cf…` |
| `files/untracked/docs.rar` | the owner's only untracked file (copied byte-for-byte, not opened) | `12858610…` |
| `state/*` | initial state, legacy and backend fingerprints, 72 documentation hashes, manifest hashes, installed versions, restore log, SHA-256 list of the creative-reference pack | see `SHA256SUMS` |
| `RECOVERY.md` | recovery instructions | listed in `SHA256SUMS` |

The working tree was clean (no staged or unstaged changes), so no patches were needed; the only untracked file was preserved as a copy. node_modules, browser binaries, build output and caches were not archived. No credentials are in the backup.

**Creative-reference pack:** `ZERO-TO-V3-PHASE-00-AGENT-PACK/` (git-ignored, 21 files) is referenced, not duplicated: its SHA-256 list (`state/reference-pack-sha256.txt`) was verified identical (`sha256sum -c`) against the full copy in `C:\workspace\zero-to-backups\phase-02.0\20261211-204223\untracked\`.

## 2. Integrity checks

- `git bundle verify` (inside a repository): "The bundle records a complete history … is okay". Run from a non-repository directory it reports "need a repository to verify a bundle"; that first attempt was repeated correctly and both outcomes are in `state/restore-verification.txt`.
- `git bundle list-heads`: the four refs above.
- `sha256sum -c SHA256SUMS`: all OK (re-generated after the restore log was appended).

## 3. Restoration test (actual)

Performed in an independent scratch directory (`%TEMP%\claude\…\scratchpad\p023\restore-pre\`), outside both project workspaces. No remote fetch, no change to the active or legacy repository, no branch or worktree added to the active repository (`git worktree list` unchanged: 2).

| Check | Result |
|---|---|
| `git clone --branch main <bundle> restored` then fetch `old-zeroto` from the bundle | OK |
| restored `main` / `old-zeroto` | 2ac9607db852841788950850a2cfe21e834f21f7 / 75a01185d89369e7a32775ce41647000bf38261e |
| parent history | 31 commits; `git log` shows 2ac9607 → 655c57a → 5f80f85 → 234297d → e78c840 …; base 518bc68 present |
| `git fsck --no-dangling` | exit 0 |
| Phase 00 specification | committed blob SHA-256 `093d1c73…` = active file |
| application-shell source | `client/src/app/shell/{AppShell,RouteError,SceneHost,SiteFooter,SiteHeader}.tsx` present |
| manifests | committed blobs `5ef36447…` / `dffb48cf…` = active files |
| accepted documentation | 69 tracked files under `docs/phases`; `git ls-files -s` of the restore is **identical** to the active HEAD index |
| untracked file | `cmp` of the backup copy of `docs.rar` with the original: identical |

Note: the clone runs with `core.autocrlf=true`, so checked-out text files have CRLF endings and different file hashes; the committed blobs are byte-identical (verified with `git show main:<path> | sha256sum`).

**Result: restoration verified.** Phase 02.3 implementation started only after this.

## 4. Recovery instructions

    cd C:\workspace\zero-to-backups\phase-02.3\20261214-081525
    sha256sum -c SHA256SUMS
    git clone --branch main bundle/zero-to-main-and-legacy.bundle <scratch>\restored
    git -C <scratch>\restored fetch <this folder>\bundle\zero-to-main-and-legacy.bundle refs/heads/old-zeroto:refs/heads/old-zeroto

Never restore into `C:\workspace\zero-to` or `C:\workspace\old zeroto` without the owner's instruction.

## 5. Final checkpoint (after the Phase 02.3 commits)

Requirement: after the local delivery commits, create a second, separate verified checkpoint containing them, leave the pre-phase backup unchanged, and record the checkpoint's manifest and checksum **outside the repository** (a hash written into a commit would change that commit). Location: `C:\workspace\zero-to-backups\phase-02.3-final\<timestamp>\` with its own `SHA256SUMS`, `RECOVERY.md` and `state/restore-verification.txt`; the raw evidence that is not committed (the screen recording and JSON) is stored there too. The exact path, bundle checksum and restoration result are reported in the Phase 02.3 final chat report. No previous recovery package may be deleted.
