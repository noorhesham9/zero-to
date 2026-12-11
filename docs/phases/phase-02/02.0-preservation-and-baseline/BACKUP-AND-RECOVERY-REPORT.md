# Phase 02.0 — Backup and recovery report

## 1. Location and identity

| Item | Value |
|---|---|
| Backup path | `C:\workspace\zero-to-backups\phase-02.0\20261211-204223\` |
| Location rules | Outside the repository and outside `C:\workspace\old zeroto`; new timestamped directory (no earlier backup existed; nothing overwritten) |
| Created | 2026-12-11 20:42:23 +02:00, **before any cleanup** |
| Base commit | `518bc6898e04b1297e01b6b9b53155fce294c52f` |
| Files | 87 data files plus 4 index files (`MANIFEST.md`, `RECOVERY.md`, `SHA256SUMS`, `FILE-INVENTORY.tsv`) |
| Size | 160,702,038 bytes of data files (the Git bundle is 157,100,664 bytes) |
| Manifest | `MANIFEST.md` |
| Inventory | `FILE-INVENTORY.tsv` (path, bytes, SHA-256) |
| Recovery instructions | `RECOVERY.md` |

## 2. Contents

| Required item | Where | Status |
|---|---|---|
| Original base commit identity | `state/BASE-COMMIT.txt`, `state/initial-state.txt` | Included |
| Staged changes | `patches/staged-index.binary.patch` (0 bytes: nothing was staged) | Included (empty) |
| Unstaged changes, binary-capable patch | `patches/unstaged-working-tree.binary.patch` (`git diff --binary`, 147,203 bytes) | Included |
| Deleted-file information | `patches/deleted-tracked-files.txt` + original content in `deleted-from-head/` (8 files) | Included |
| Modified application files (previous redesign source, exact bytes) | `modified-working-copy/` (13 files) | Included |
| All untracked project files | `untracked/` (50 files) | Included |
| Original brand and campaign assets | Tracked: in the bundle (full history). Untracked derivatives: `untracked/client/src/assets/campaigns/`, `campaign-preview.webp` | Included |
| Previous redesign images | `untracked/client/src/assets/zero-sculpture-*.webp`, `untracked/client/docs/*.webp` | Included |
| Fonts and licence files | `untracked/client/src/assets/fonts/`, `untracked/client/public/licenses/` | Included |
| Existing documentation, Phase 00 spec, Phase 01 reports, `AGENTS.md`, `CLAUDE.md` | `untracked/` | Included |
| Original agent reference pack and its archive | `untracked/ZERO-TO-V3-PHASE-00-AGENT-PACK/`, `untracked/ZERO-TO-V3-PHASE-00-AGENT-PACK.zip` | Included |
| Configuration for recovery | All tracked configuration is in the bundle; no ignored configuration was required (no env files exist) | Included |
| Full repository history and refs | `bundle/zero-to-all-refs.bundle` (`git bundle create --all`) | Included |

Deliberately not copied: `node_modules/` (regenerable), `client/dist/` (build output), `.git/` internals (covered by the bundle). No secrets exist in the backup.

## 3. Verification results (actual)

| Check | Command / method | Result |
|---|---|---|
| Checksums | `sha256sum -c --quiet SHA256SUMS` (87 entries) | **PASS**: all OK |
| Bundle integrity | `git bundle verify` | **PASS**: "is okay"; heads `main` 518bc68, `old-zeroto` 75a0118 |
| Zip is a duplicate of the pack folder | Python `zipfile` comparison | **PASS**: 21/21 files byte-identical |
| Restoration A (patch method) | Base tree from the **bundle only** (throwaway bare object store in the session scratchpad) → `git archive 518bc68` → `git apply --binary` → overlay `untracked/` → compare with the live working tree (`cmptree.py`) | **PASS (content)**: 127/127 paths; 115 byte-identical; 12 differ only in CRLF/LF line endings (the extracted base is converted by `core.autocrlf=true`); 0 content differences |
| Restoration B (byte-exact method) | Same base → remove the 8 deleted files → overlay `modified-working-copy/` and `untracked/` | **PASS**: 127/127 files byte-identical |
| Deleted files | Compare `deleted-from-head/*` with `git show HEAD:<path>` | **PASS**: 8/8 identical |
| Staged/unstaged states | Staged patch empty; unstaged patch applies cleanly | **PASS** |
| Documentation hashes | Spec, `AGENTS.md`, `CLAUDE.md` and nine Phase 01 reports in `untracked/` match `INITIAL-REPOSITORY-STATE.md` §4 (covered by the 127/127 comparison) | **PASS** |

The restoration tests ran in `…\scratchpad\p020\restore-test*`, a session-scoped temporary directory outside both workspaces. They used a bare object store with no branches. **No branch or worktree was created in the project repository.** Comparison results are stored in the backup (`state/restore-compare-1.json`, `state/restore-compare-2.json`).

## 4. Outcome

Backup creation: **PASS**. Restoration verification: **PASS**. Cleanup was allowed to proceed only after both passed.

## 5. Recovery quick reference

See `RECOVERY.md` in the backup. Summary:

- Byte-exact full restore: extract 518bc68 from the bundle, delete the 8 listed files, overlay `modified-working-copy/` and `untracked/`.
- Single items: `deleted-from-head/<path>`, `modified-working-copy/<path>`, `untracked/<path>`, or `git show 518bc68:<path>`.
- Never restore into `C:\workspace\old zeroto`.
