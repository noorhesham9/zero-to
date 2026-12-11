# ZERO-TO V3 — Phase 01 Repository Baseline

Audit date: 2026-12-11. Evidence labels are defined in [PHASE-01-AUDIT-REPORT.md](PHASE-01-AUDIT-REPORT.md).

## 1. Repository identity (VERIFIED)

| Field | Value | Source |
|---|---|---|
| Local toplevel | `C:/workspace/zero-to` | `git rev-parse --show-toplevel` |
| Remote | `origin https://github.com/noorhesham9/zero-to.git` (fetch and push; no credentials embedded) | `git remote -v` |
| Visibility | Public | `gh api repos/noorhesham9/zero-to` |
| Default branch | `main` | same |
| Created | 2025-03-22T18:32:42Z | same |
| Last pushed | 2026-12-11T14:08:16Z | same |
| Repository size reported by GitHub | 152,653 KB | same |
| Current branch | `main` | `git branch --show-current` |
| Current HEAD | `518bc6898e04b1297e01b6b9b53155fce294c52f` ("try to fix load", 2025-06-29) | `git rev-parse HEAD` |

## 2. Branches

| Branch | Local SHA | Verified Remote SHA | Status | Recommended Role |
|---|---|---|---|---|
| `main` | `518bc6898e04b1297e01b6b9b53155fce294c52f` | `518bc6898e04b1297e01b6b9b53155fce294c52f` | In sync with `origin/main`. Not protected on GitHub (`protected: false`). Working tree has uncommitted changes. | V3 base commit. Remains untouched. |
| `old-zeroto` | `75a01185d89369e7a32775ce41647000bf38261e` | `75a01185d89369e7a32775ce41647000bf38261e` | In sync with `origin/old-zeroto`. Not protected on GitHub. Checked out in worktree `C:/workspace/old zeroto`, clean except ignored `client/.vercel/`, `client/dist/`, `client/node_modules/`. | Frozen legacy delivery. Never merged into V3. |
| `v3-cinematic-experience` | — | — | Does not exist locally or remotely. | Create only after Phase 02 authorization and base SHA approval. |

Remote verification method: `git ls-remote --heads --tags origin` (live, no local metadata written) and `gh api repos/noorhesham9/zero-to/branches`. Both returned exactly two heads, `main` and `old-zeroto`, with the SHAs above. Local remote-tracking refs match them. The last local `FETCH_HEAD` write was at 15:22 on 2026-12-11 from the previous session; no fetch was made in this phase.

Other repository state (VERIFIED):

| Item | Value |
|---|---|
| Tags | None (local and remote) |
| Stash entries | 0 |
| Worktrees | 2: `C:/workspace/zero-to` (`main`) and `C:/workspace/old zeroto` (`old-zeroto`) |
| Experimental or V3 branches | None |
| GitHub webhooks | None (`gh api …/hooks` returned `[]`) |
| GitHub environments | `Preview – zero-to`, `Preview – zero-too`, `Production`, `Production – zero-to`, `Production – zero-to-63zy`, `Production – zero-too` (created by Vercel's Git integration) |

## 3. Commit history

25 commits exist in total. 21 are reachable from `main`; 4 exist only on `old-zeroto`.

| SHA | Date | Message | On |
|---|---|---|---|
| `75a0118` | 2026-12-11 | Remove the window-load loading screen; intro ends at max(1.5 s, load) | old-zeroto |
| `20e1cde` | 2026-12-11 | Convert remaining section and project images to WebP | old-zeroto |
| `e0417c0` | 2026-12-11 | Swap the three heaviest images and lazy-load section images | old-zeroto |
| `b900795` | 2026-12-11 | Replace homepage background video with static frame collage | old-zeroto |
| `518bc68` | 2025-06-29 | try to fix load | main (HEAD) |
| `29311c0` | 2025-06-29 | 5 SECONDS TO DISAPEAR THE ALERT | main |
| `789d7aa` | 2025-06-29 | finish form and it's alert | main |
| `bd74b60` | 2025-06-29 | update cors | main |
| `c1002c5` | 2025-06-29 | edit | main |
| `879f93d` | 2025-06-29 | edit server | main |
| `99c8bc1` | 2025-06-29 | update server | main |
| `ab76d77` | 2025-06-28 | Merge branch 'main' of https://github.com/noorhesham9/zero-to | main |
| `30fb92b` | 2025-06-28 | update gitignore | main |
| `302b29e` | 2025-06-26 | git add .gitignore | main |
| `564c4eb` | 2025-06-26 | add theme | main |
| `f5a84db` | 2025-06-24 | unfortunately remove prricing and twitter | main |
| `979ca61` | 2025-06-23 | (Arabic) fix naming and CSS issues | main |
| `d960e10` | 2025-06-23 | finish intro loading edit pricing page and more | main |
| `48c935a` | 2025-04-18 | add server | main |
| `e539a51` | 2025-04-18 | add server to messages and finish conatct slide | main |
| `de8cb68` | 2025-03-29 | edit on latest project | main |
| `6393542` | 2025-03-27 | finish about us and our philosophy | main |
| `3765090` | 2025-03-22 | some edits in home page | main |
| `14ec20d` | 2025-03-22 | edit style pagination | main |
| `6f4b0d3` | 2025-03-22 | finish home | main |

## 4. Working-tree status (captured at 18:22, preserved exactly)

`git status --porcelain=v1 -uall` returned 62 lines. Diff SHA-256: `ca69e7b9e07d11efb491b66785149595cc616d1310ae18ac440652d615f23e86`. Index mtime: epoch 1796993770 (14:56), size 9,087 bytes.

### Modified tracked files (13): previous redesign

- `client/README.md`
- `client/index.html`
- `client/src/App.jsx`
- `client/src/index.css`
- `client/src/components/LatestProjects/LatestProjects.jsx`
- `client/src/components/OurPhilosophy/OurPhilosophy.jsx`
- `client/src/components/Pricing/Pricing.jsx`
- `client/src/components/Servecies/Services.jsx`
- `client/src/components/aboutUs/AboutUs.jsx`
- `client/src/components/contactUS/ContactUs.jsx`
- `client/src/components/footer/Footer.jsx`
- `client/src/components/header/Header.jsx`
- `client/src/components/home/Home.jsx`

### Deleted tracked files (8): previous redesign

- `client/src/components/Loading/Loading.css`, `Loading.jsx`
- `client/src/components/home/BubblesScreenSaver.css`, `BubblesScreenSaver.jsx`
- `client/src/components/intro/LogoIntro.jsx`, `intro.css`, `intro.jsx`, `logo.jsx`

### Untracked: previous redesign

- `client/docs/desktop.webp`, `mobile.webp`, `original-sections.webp`, `scroll.webp`
- `client/public/licenses/DM-Sans-OFL.txt`, `Instrument-Serif-OFL.txt`
- `client/src/assets/campaign-preview.webp`
- `client/src/assets/campaigns/aghnam.webp`, `efreshha.webp`, `estate.webp`, `monstel.webp`
- `client/src/assets/fonts/dm-sans-latin.woff2`, `instrument-serif-italic.woff2`
- `client/src/assets/zero-sculpture-560.webp`, `zero-sculpture-1040.webp`
- `client/src/components/LatestProjects/projects.js`

### Untracked: new documentation

- `AGENTS.md`
- `CLAUDE.md`
- `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md`
- `ZERO-TO-V3-PHASE-00-AGENT-PACK/` (spec, 19 KPR screenshots, historical review)
- `ZERO-TO-V3-PHASE-00-AGENT-PACK.zip`

### Untracked: created by this phase's documentation exception

- `docs/phases/phase-01/` (the nine Phase 01 reports). Created after the audit's final-state capture, under the owner's documentation exception.

### Ignored local state (not part of the repository)

- `client/node_modules/`, `client/dist/`, `Server/node_modules/` are present locally (ignored by `.gitignore`).
- No `Server/config.env` exists locally. No secrets were found or read.

## 5. Documentation integrity (VERIFIED)

| Check | Result |
|---|---|
| `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md` vs pack copy vs zip copy | All three SHA-256 `093d1c73622f673219ac7db0466c0a85f178f6198bacefe751261c4f742a7d61` |
| All 21 files in `ZERO-TO-V3-PHASE-00-AGENT-PACK/` vs `ZERO-TO-V3-PHASE-00-AGENT-PACK.zip` | 21 of 21 match byte for byte |
| `CLAUDE.md` | Exactly `@AGENTS.md` followed by a newline |
| `AGENTS.md` | 30 lines. Requires reading the spec every session (line 6). Protects `main`, `old-zeroto` and production deployments (line 14). Defines the three hold behaviours: Create persists (line 17), Decode temporary (line 18), Transform temporary (line 19). Forbids editing the spec and requires a dated amendment log (line 26). KPR references are inspiration only. |
| Silent changes to approved decisions in documentation | None found. Conflicts exist only in the uncommitted redesign code (see [CONTENT-INVENTORY.md](CONTENT-INVENTORY.md)). |

## 6. Current architecture summary

| Layer | Committed `main` | Uncommitted redesign | `old-zeroto` |
|---|---|---|---|
| Framework | React 18.3.1, Vite 6.3.5, JavaScript | Same toolchain | Same toolchain |
| Layout | Vertical full-screen Swiper | Native scrolling sections | Swiper (as main) |
| UI libraries in use | MUI, framer-motion, Swiper, Font Awesome, Formik, Yup, axios | React only | As main |
| Hero media | Autoplay `home_video.mp4` + bubbles | AI sculpture image + CSS scroll scene | WebP collage |
| Contact | Formik + axios, swallows errors | Native `fetch`, guarded | As main |
| Backend | Express + MongoDB + Nodemailer | Unchanged | CORS allowlist adds `https://zeroto-eg.vercel.app` |

Details: [PHASE-01-AUDIT-REPORT.md](PHASE-01-AUDIT-REPORT.md) section 3.

## 7. Questions answered

| Question | Answer | Evidence |
|---|---|---|
| Actual current state of `main` | `518bc68`, identical locally and remotely; uncommitted redesign on top in the working tree | VERIFIED |
| Actual current state of `old-zeroto` | `75a0118`, identical locally, in its worktree and remotely | VERIFIED |
| Is the legacy delivery isolated? | As a branch and as the `zeroto-eg` Vercel project, yes. Its pushes did trigger Preview deployments in the Git-linked `zero-to` and `zero-too` projects. | VERIFIED |
| Do the improved site and the original share a branch? | Yes. The original is committed on `main`; the redesign is uncommitted on the same checkout. | VERIFIED |
| Unfinished changes that should not go into V3 as-is | The redesign's headline, reworded philosophy and AI hero sculpture conflict with locked decisions | VERIFIED |
| Is existing experimental work worth preserving? | Yes: accessible form, menu, adaptive gating, local fonts, lazy images, README findings | VERIFIED (source review) |
| Recommended V3 starting commit | `main` at `518bc6898e04b1297e01b6b9b53155fce294c52f` with selective migration (Option C) | See [V3-STARTING-STRATEGY.md](V3-STARTING-STRATEGY.md) |

## 8. Recommended V3 base

- Branch: `main`
- SHA: `518bc6898e04b1297e01b6b9b53155fce294c52f`
- Why not `old-zeroto`: it is a frozen legacy delivery. Its improvements (WebP conversions, collage) can be re-derived from the originals on `main`, and its CORS edit belongs to the legacy site.
- Why not the working tree: it has no SHA, it is not reproducible, and it contains locked-decision conflicts.
- Precondition: re-run `git ls-remote --heads origin` immediately before branch creation to confirm `main` has not moved.

## 9. Initial and final state comparison

| Item | Initial (18:22) | Final (18:39) |
|---|---|---|
| Fingerprint file SHA-256 (first 16) | `69a6eb4f3330ed3a` | `69a6eb4f3330ed3a` |
| Result | Identical: no repository change during the audit | |

The only later repository change is the creation of `docs/phases/phase-01/` under the owner's explicit documentation exception. See [LEGACY-PROTECTION-REPORT.md](LEGACY-PROTECTION-REPORT.md).
