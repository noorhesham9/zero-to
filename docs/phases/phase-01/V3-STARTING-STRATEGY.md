# ZERO-TO V3 — Phase 01 Starting Strategy Assessment

Audit date: 2026-12-11. Evidence labels are defined in [PHASE-01-AUDIT-REPORT.md](PHASE-01-AUDIT-REPORT.md).

This document compares three ways to start V3. **No strategy was executed in Phase 01.**

## 1. Evidence base

| Fact | Evidence |
|---|---|
| Committed baseline `518bc6898e04b1297e01b6b9b53155fce294c52f` is identical locally and on GitHub | VERIFIED (`git ls-remote`, GitHub API) |
| The previous redesign exists only as uncommitted changes and untracked files in the main checkout | VERIFIED (`git status`: 13 modified, 8 deleted, untracked assets, fonts, `projects.js`, docs) |
| The redesign removes Swiper, MUI, framer-motion, Formik, Yup and axios from active code | VERIFIED (import scan) |
| The redesign improves accessibility and contact handling | VERIFIED (skip link, `:focus-visible`, reduced-motion rules, labelled inputs, `role="status"`, double-submit guard, reset only on success) |
| The redesign includes an adaptive still mode (reduced motion, Save-Data, ≤ 2 GB memory, ≤ 2 cores, short screens) | VERIFIED (`client/src/components/home/Home.jsx:16,43`) |
| The redesign reports a smaller bundle (JS 247.72 KB → 50.91 KB gzip) and better LCP (3.54 s → 1.83 s) | HISTORICAL (redesign README, local measurement) |
| The redesign conflicts with locked decisions: headline "From zero to impact.", philosophy reworded to "Our clients are our partners.", AI-generated hero sculpture | VERIFIED (`Home.jsx:95`, `OurPhilosophy.jsx:5`, `client/README.md`) |
| The redesign rewrote all service and campaign descriptions (not owner-approved) | VERIFIED (`Services.jsx:1-8`, `projects.js:6-19`) |
| The approved V3 architecture is React + Vite with a persistent R3F Canvas, GSAP, Zustand and React Router | Phase 00 spec, decision 00.17 |

## 2. Options

### Option A — Start V3 from the clean committed baseline

| Aspect | Assessment |
|---|---|
| Technical advantages | Reproducible SHA; matches what is deployed in production; clean history; no uncommitted state to reason about |
| Disadvantages | Carries Swiper, MUI, Emotion, framer-motion, Formik, Yup and axios, all of which V3 replaces; contact form swallows errors; no accessibility foundations |
| Existing functionality preserved | Original copy (including "Our Customers Are Our Partners"), all original assets, original backend contract |
| Performance implications | Worst starting point: ~249 KB gzip JS (MEASURED NOW on the live build), autoplay video, 16 ms interval, 8.3 s intro, all of which must be removed |
| Risk of losing existing work | **High** for the redesign if the working tree is later reset or cleaned without an archive |
| Compatibility with approved V3 architecture | Neutral: almost every frontend subsystem is replaced in V3 anyway |

### Option B — Preserve and build upon the previous uncommitted redesign

| Aspect | Assessment |
|---|---|
| Technical advantages | Lightest code; accessible patterns already present; adaptive gating; improved contact handling; local fonts; lazy images |
| Disadvantages | No commit SHA, so the base is not reproducible or auditable; contains locked-decision conflicts (headline, philosophy wording, AI hero); rewritten copy is not owner-approved; orphaned files (`Pricing.jsx`, `style.css`, `theme.jsx` and others) remain; manifest still lists unused dependencies |
| Existing functionality preserved | Redesign form, menu, gating, accessibility and layout |
| Performance implications | Best starting point (HISTORICAL measurement) |
| Risk of losing existing work | Low for the redesign; **the original copy would have to be restored by hand** |
| Compatibility with approved V3 architecture | Partial: its CSS-only scroll scene and editorial layout differ from the approved cinematic 3D direction |

### Option C — Start from the committed baseline and selectively migrate proven improvements

| Aspect | Assessment |
|---|---|
| Technical advantages | Reproducible, auditable base; keeps the original copy; takes only the redesign patterns that fit V3; excludes the conflicts |
| Disadvantages | Each migrated piece needs a deliberate decision and review |
| Existing functionality preserved | Original copy and assets from `main`; from the redesign: native contact form handling, accessible header menu, skip link and focus styles, reduced-motion and adaptive still-mode pattern, lazy-image pattern, 760² campaign thumbnails, README findings |
| Performance implications | Best achievable once the legacy UI libraries are removed from the V3 tree |
| Risk of losing existing work | **None**, provided the preservation procedure below runs first |
| Compatibility with approved V3 architecture | **Best** |

### Migration candidates for Option C

| Item from the redesign | Migrate? | Reason |
|---|---|---|
| Contact form logic (guard, success check, status region) | Yes | Directly supports "success only after confirmed server success" |
| Header menu accessibility behaviour | Yes | Basis for fullscreen mobile navigation |
| Skip link, `:focus-visible`, reduced-motion handling | Yes | Accessibility requirement |
| Adaptive still-mode checks | Yes | Seed for the Quality Engine |
| Lazy IntersectionObserver image loading | Yes | On-demand loading |
| 760² campaign thumbnails | Yes, as thumbnails only | Already optimized |
| DM Sans / Instrument Serif fonts | No (not V3 candidates) | V3 fonts are chosen in Phase 03 |
| Hero headline "From zero to impact." | **No** | Conflicts with the approved headline |
| Philosophy "Our clients are our partners." | **No** | Conflicts with the original philosophy |
| AI-generated sculpture images | **No** | Not derived from brand geometry |
| Rewritten service and campaign copy | **No** (unless the owner approves it) | Not original content |
| CSS scroll scene | No | Replaced by the V3 scroll and transition engines |

## 3. Recommendation

**Option C**, based on `main` at **`518bc6898e04b1297e01b6b9b53155fce294c52f`**.

Reasons, from the evidence above:

1. It is the only option with a reproducible base SHA that also keeps the redesign's proven improvements.
2. It keeps the original approved copy intact without manual restoration.
3. It excludes the three locked-decision conflicts by default.
4. With the preservation procedure, no existing work can be lost.

## 4. Safe preservation procedure (future; requires owner authorization)

This procedure must not run in Phase 01. It is designed so the main checkout is never modified.

1. **Archive the redesign without touching the index or working tree.**
   - Write `git diff --binary` of the working tree to a patch file stored outside the repository (for example `redesign-2026-12-11.patch`).
   - Copy every untracked file of the redesign (listed in [REPOSITORY-BASELINE.md](REPOSITORY-BASELINE.md) section 4) to the same archive location, keeping relative paths.
   - Record SHA-256 hashes of the patch and every archived file, and compare them with the Phase 01 fingerprint.
2. **Re-verify the base.** Run `git ls-remote --heads origin` and confirm `main` is still `518bc6898e04b1297e01b6b9b53155fce294c52f`.
3. **Create V3 in a new worktree,** never by switching the main checkout:
   `git worktree add ../zero-to-v3 -b v3-cinematic-experience 518bc6898e04b1297e01b6b9b53155fce294c52f`
   The main checkout, its uncommitted redesign and its untracked documentation stay exactly as they are.
4. **Carry the documentation into V3.** Copy `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md`, `AGENTS.md`, `CLAUDE.md` and `docs/phases/phase-01/` into the V3 worktree, verify their hashes, and commit them as the first V3 commit (only when the owner authorizes commits).
5. **Optional archive branch** (owner decision): in a separate worktree based on `518bc68`, apply the patch and untracked files and commit them to `archive/redesign-2026-12-11`. This gives the redesign a permanent SHA without touching `main`.
6. **Do not push** any new branch until the preview-deployment decision for the `zero-tos-projects` team is made (risk R01).
7. Migrate individual redesign improvements into the V3 worktree by copying from the archive, one reviewed change at a time.

## 5. Owner decisions needed

1. Approve Option C and the base SHA.
2. Approve the preservation procedure, including whether to create the optional archive branch.
3. Decide how Git-triggered previews in `zero-tos-projects` are handled before any V3 push.
4. Confirm whether any rewritten redesign copy should be kept (default: no).
