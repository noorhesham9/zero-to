# Phase 02.0 — Initial repository state

Captured 2026-12-11 20:39:58 +02:00, before any Phase 02.0 change. All Git commands used `GIT_OPTIONAL_LOCKS=0`. The raw capture is preserved in the backup at `state/initial-state.txt` and `state/legacy-initial.txt`.

## 1. Identity

| Item | Value |
|---|---|
| Repository root | `C:/workspace/zero-to` |
| Current branch | `main` |
| HEAD | `518bc6898e04b1297e01b6b9b53155fce294c52f` ("try to fix load") |
| Expected from Phase 01 | `518bc6898e04b1297e01b6b9b53155fce294c52f`: **matches** |
| Remote | `origin https://github.com/noorhesham9/zero-to.git` (fetch and push; no credentials in the URL) |
| Remote heads (`git ls-remote`, live) | `main` 518bc68…, `old-zeroto` 75a0118… |

## 2. Refs and worktrees

| Ref | SHA |
|---|---|
| `refs/heads/main` | `518bc6898e04b1297e01b6b9b53155fce294c52f` |
| `refs/heads/old-zeroto` | `75a01185d89369e7a32775ce41647000bf38261e` |
| `refs/remotes/origin/HEAD`, `origin/main` | `518bc6898e04b1297e01b6b9b53155fce294c52f` |
| `refs/remotes/origin/old-zeroto` | `75a01185d89369e7a32775ce41647000bf38261e` |
| `refs/codex/turn-diffs/checkpoints/…/1b651cf9-…` | `b350fe6d07a90997290e3a0e41f967b40db9fbed` (a tool checkpoint ref. It was already present in Phase 01 and is not a branch. Left untouched.) |

Worktrees: `C:/workspace/zero-to` (`main`) and `C:/workspace/old zeroto` (`old-zeroto`). Stash: 0 entries. Tags: none.

## 3. Working tree

| Category | Count | Detail |
|---|---|---|
| Staged changes | 0 | `git diff --cached` empty (SHA-256 of empty input `e3b0c442…b855`) |
| Modified tracked (unstaged) | 13 | `client/README.md`, `client/index.html`, `client/src/App.jsx`, `client/src/index.css`, and the components `LatestProjects.jsx`, `OurPhilosophy.jsx`, `Pricing.jsx`, `Services.jsx`, `AboutUs.jsx`, `ContactUs.jsx`, `Footer.jsx`, `Header.jsx`, `Home.jsx` |
| Deleted tracked | 8 | `Loading/Loading.css`, `Loading/Loading.jsx`, `home/BubblesScreenSaver.css`, `home/BubblesScreenSaver.jsx`, `intro/LogoIntro.jsx`, `intro/intro.css`, `intro/intro.jsx`, `intro/logo.jsx` |
| Untracked | 50 | Redesign assets and code (16), new documentation (12: `AGENTS.md`, `CLAUDE.md`, spec, nine Phase 01 reports), agent pack (21 files) and its zip (1) |
| Unstaged diff SHA-256 (`git diff --binary`) | — | `ca69e7b9e07d11efb491b66785149595cc616d1310ae18ac440652d615f23e86`, **identical to the Phase 01 capture** |
| Index | — | mtime 1796993770, 9,087 bytes (identical to Phase 01) |
| Ignored local state | — | `client/node_modules/`, `Server/node_modules/`, `client/dist/` |
| Secrets / env files | 0 | No `*.env` or `config.env` found |

Comparison with Phase 01: refs, worktrees, porcelain status, diff hash and index are identical. The only difference is the nine Phase 01 reports created under the owner's documentation exception. **No unexpected owner change was found.**

## 4. Documentation hashes (SHA-256)

| File | SHA-256 |
|---|---|
| `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md` | `093d1c73622f673219ac7db0466c0a85f178f6198bacefe751261c4f742a7d61` (= Phase 01, = pack copy) |
| `AGENTS.md` (before Phase 02.0 alignment) | `3fcbd1ff7beeef3cc26f7b8548bec943b23aa6c711f18d9b95df84c4372fd6a0` |
| `CLAUDE.md` | `336cc4fbf19beaada7ccf9986414fa91851a8d7a07dfb3ccbe800a69eed0ab49` |
| `docs/phases/phase-01/ASSET-INVENTORY.md` | `ef81301c4f11aaaeb930a4df400f9c6e5bf2ac2fa36add24f86156551373704e` |
| `docs/phases/phase-01/CONTENT-INVENTORY.md` | `1d61fcbeb42151c47b9f1cf9718f7e74cc2b17ea90f57af71d2038b01647dba5` |
| `docs/phases/phase-01/DEPENDENCY-COMPATIBILITY.md` | `26a20dd7b1964231e93e657ac8e56d9035d37bffbf7f495447b7300b0d850718` |
| `docs/phases/phase-01/LEGACY-PROTECTION-REPORT.md` | `25b019bd3f1ecc72983ef5fe7a91d4a435da6d3b6229234c5cbdf32508e1f9f0` |
| `docs/phases/phase-01/PHASE-01-ACCEPTANCE-CHECKLIST.md` | `5d03215ef20af5fa49781f023aa1f6334f00089457bb06a28b0017ee35b33a0d` |
| `docs/phases/phase-01/PHASE-01-AUDIT-REPORT.md` | `88d6e482729f7e1f020ad389aa4dd262640c07f4b32a2572b0fd66e600a624c3` |
| `docs/phases/phase-01/REPOSITORY-BASELINE.md` | `8541fb8cae939e592fa75f84f0aadd4b389fa032f4e8712368eaf7551b64b068` |
| `docs/phases/phase-01/V3-IMPLEMENTATION-RISKS.md` | `b3184158b3c28214e41ac9287ffd5edc653b7f91d99d5a68ada366531e4abf54` |
| `docs/phases/phase-01/V3-STARTING-STRATEGY.md` | `329403b6e15814cb198bdc369dc795546970270b3f6a8ef4350616c82005bae7` |

## 5. Untracked project files and relevant binary assets (SHA-256, first 12)

| File | SHA-256 (12) |
|---|---|
| `client/src/assets/campaigns/estate.webp` | `f047c4ffd04f` |
| `client/src/assets/campaigns/aghnam.webp` | `6b798a667c9c` |
| `client/src/assets/campaigns/efreshha.webp` | `fbb09f38c117` |
| `client/src/assets/campaigns/monstel.webp` | `54a2ce3460e0` |
| `client/src/assets/campaign-preview.webp` | `c78ddbbdd9ca` |
| `client/src/assets/zero-sculpture-1040.webp` | `740d38c44c81` |
| `client/src/assets/zero-sculpture-560.webp` | `f28722cb5745` |
| `client/src/assets/fonts/dm-sans-latin.woff2` | `9fea608a947e` |
| `client/src/assets/fonts/instrument-serif-italic.woff2` | `5a51946dfffa` |
| `client/public/licenses/DM-Sans-OFL.txt` | `9af361903324` |
| `client/public/licenses/Instrument-Serif-OFL.txt` | `129ed7618959` |
| `client/src/components/LatestProjects/projects.js` | `872786c8f77a` |
| `client/docs/desktop.webp`, `mobile.webp`, `original-sections.webp`, `scroll.webp` | `7a6bf81cf310`, `ef815379a3a8`, `1083a16c6933`, `01c55ca102f3` |
| `ZERO-TO-V3-PHASE-00-AGENT-PACK.zip` | `1e0b1178538c` |

Full 64-character hashes of all 50 untracked files are in the backup's `state/initial-state.txt`. Tracked binary assets (logos, campaign originals, video and so on) are unchanged and are identified by their Git blobs at 518bc68. Their hashes are recorded in `docs/phases/phase-01/ASSET-INVENTORY.md`.

## 6. Configuration and manifests (unchanged at capture)

- `client/package.json`, `client/package-lock.json`, `client/yarn.lock`, `Server/package.json`, `client/vite.config.js`, `client/eslint.config.js`: no diff against HEAD.
- Scripts: `dev`, `build`, `lint`, `preview`. **No `test` script exists.**
- Toolchain installed: Node v22.20.0, Vite 6.3.5.

## 7. Legacy workspace (`C:\workspace\old zeroto`)

| Item | Value |
|---|---|
| Branch / HEAD | `old-zeroto` / `75a01185d89369e7a32775ce41647000bf38261e` |
| Status | Clean; ignored only `client/.vercel/project.json`, `client/dist/…`, `client/node_modules/` |
| `git ls-files -s` SHA-256 | `307b3d19a9b5646a8c17bd0899269fc68720ca3dadb3fa22049d156697027257` |
| Tracked-file content hash | `d934005d9b86d82b2b987cf3797b002129c8de70fb2600101b97a70c8e715292` |
| File listing (path, size, mtime; excluding node_modules) hash | `a3993abf1cd90d6e5775b33f9b83ecb185bc8873fcb89a08ce4939bbe281e3f5` |
