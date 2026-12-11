# ZERO-TO V3 — Phase 01 Audit Report

| Field | Value |
|---|---|
| Phase | 01 — Repository & Asset Audit (read-only) |
| Audit date | 2026-12-11 (initial state captured 18:22 +02:00, final state 18:39 +02:00) |
| Repository | https://github.com/noorhesham9/zero-to (public, default branch `main`) |
| Local checkout | `C:/workspace/zero-to`, branch `main` |
| HEAD | `518bc6898e04b1297e01b6b9b53155fce294c52f` |
| Contract | `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md` (SHA-256 `093d1c73622f673219ac7db0466c0a85f178f6198bacefe751261c4f742a7d61`) |
| Status | Submitted for owner review. Not accepted until the owner approves. |

Evidence labels used in every Phase 01 report:

- **VERIFIED**: confirmed during this audit by a file, line, command output or API response.
- **PARTIALLY VERIFIED**: part of the claim is confirmed; the rest is stated as a limitation.
- **HISTORICAL**: reported in an earlier session or an earlier document, and not re-measured now.
- **INFERRED**: a conclusion drawn from verified evidence, not confirmed directly.
- **NOT VERIFIED**: could not be checked within the read-only scope or the available access.
- **MEASURED NOW**: a live, passive measurement taken during this audit.

## Related reports

| Report | Path |
|---|---|
| Repository baseline | [REPOSITORY-BASELINE.md](REPOSITORY-BASELINE.md) |
| Asset inventory | [ASSET-INVENTORY.md](ASSET-INVENTORY.md) |
| Content inventory | [CONTENT-INVENTORY.md](CONTENT-INVENTORY.md) |
| Dependency compatibility | [DEPENDENCY-COMPATIBILITY.md](DEPENDENCY-COMPATIBILITY.md) |
| Legacy protection | [LEGACY-PROTECTION-REPORT.md](LEGACY-PROTECTION-REPORT.md) |
| V3 implementation risks | [V3-IMPLEMENTATION-RISKS.md](V3-IMPLEMENTATION-RISKS.md) |
| V3 starting strategy | [V3-STARTING-STRATEGY.md](V3-STARTING-STRATEGY.md) |
| Acceptance checklist | [PHASE-01-ACCEPTANCE-CHECKLIST.md](PHASE-01-ACCEPTANCE-CHECKLIST.md) |

## 1. Executive summary

The repository holds five distinct baselines. They must not be confused with each other.

| # | Baseline | Location | Description | Evidence |
|---|---|---|---|---|
| 1 | Committed `main` | `518bc6898e04b1297e01b6b9b53155fce294c52f` | The original site: React 18, Vite, full-screen vertical Swiper slides, MUI, framer-motion, Formik/Yup/axios contact form, autoplay video hero. Local and GitHub SHAs match. | VERIFIED (`git rev-parse`, `git ls-remote`, GitHub branches API) |
| 2 | Actual remote `main` | GitHub `refs/heads/main` | Identical to baseline 1. | VERIFIED |
| 3 | Uncommitted previous redesign | Working tree of `main` | 13 modified files, 8 deleted files, new assets and fonts. A lighter, editorial, single-page site without Swiper or MUI. No deployment of it was found. | VERIFIED (`git status`, `git diff --stat`: 21 files, +657 / −2806 lines) |
| 4 | New documentation | Untracked | `AGENTS.md`, `CLAUDE.md`, `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md`, the agent pack and its zip. | VERIFIED (hashes in [REPOSITORY-BASELINE.md](REPOSITORY-BASELINE.md)) |
| 5 | Frozen legacy branch | `old-zeroto` at `75a01185d89369e7a32775ce41647000bf38261e` | The legacy delivery (video collage, WebP images, lazy loading, shorter intro). Checked out only in the separate worktree `C:/workspace/old zeroto`. | VERIFIED |
| — | Proposed V3 | Not present | No V3 branch, code, 3D, GSAP, shaders, hold interactions or audio exist anywhere in the repository. | VERIFIED (dependency and import scans) |

### Most important findings

1. **The production contact API fails today, and the failure point is identified.**
   - MEASURED NOW: passive `GET https://zero-to.vercel.app/` and `GET https://zero-to.vercel.app/Api/v1` both returned HTTP 500 with body `{"message":"Internal Server Error"}`.
   - VERIFIED: that exact body is produced only by the catch branch at `Server/api/index.js:20-22`, which wraps `mongoose.connect` (`Server/api/index.js:8-16`). Express routes return different bodies.
   - INFERRED: the MongoDB connection fails before Express handles the request. Likely causes are a missing or rotated `CONN_STR`, the Atlas network access list, or a paused or deleted cluster.
   - NOT VERIFIED: the root cause. Confirming it needs runtime logs from a Vercel team this audit cannot access.
   - HISTORICAL: the previous session recorded HTTP 500 on `POST /Api/v1/sendMessage`. No POST was sent in this phase.
2. **Two Vercel teams are involved, and one is inaccessible.**
   - VERIFIED (GitHub deployments API): team slug `zero-tos-projects` hosts Git-linked projects `zero-to` (API) and `zero-too` (frontend). Their production deployments are at `518bc68` (2025-06-29).
   - VERIFIED (Vercel MCP): the accessible team `noor-eldeen-heshams-projects` holds `zeroto-eg` (`prj_gAfJf2bWFrV057MCTiIyvyzwqOia`), `e-commerce-server` and `prime-tours`. `zeroto-eg` is not Git-linked (HISTORICAL from the previous session's deploy; the project exists, VERIFIED).
   - VERIFIED: pushes to `old-zeroto` created 8 Preview deployments in the inaccessible projects. A pushed V3 branch will do the same unless this is addressed.
3. **Deep links return 404 on both live frontends** (MEASURED NOW). There is no SPA fallback rewrite, which V3's shareable project URLs require.
4. **A true vector logo exists.** `client/public/Zero-To-logoWhite.svg` and `client/public/Zero-To-logo-wos.svg` (1,794 bytes each) contain vector path data. The 13 MB "logo" SVGs in `client/src/assets/` are raster PNGs wrapped in SVG.
5. **The uncommitted redesign conflicts with locked Phase 00 decisions:**
   - Hero headline "From zero to impact." (`client/src/components/home/Home.jsx:95`) instead of **FROM ZERO. TO EVERYTHING.**
   - Philosophy reworded to "Our clients are our partners." (`client/src/components/OurPhilosophy/OurPhilosophy.jsx:5`). The original is **"Our Customers Are Our Partners"** (`OurPhilosophy.jsx:6` at HEAD).
   - Hero sculpture images `zero-sculpture-560.webp` and `zero-sculpture-1040.webp` are AI-generated, per the provenance section of the redesign's `client/README.md`. They are not derived from brand geometry and cannot serve as The Living Zero.
6. **Campaign material is thin.** Each of the four campaigns has one final artwork and no layered sources, video, colour specifications, deliverables or case-study data. Three HEAD descriptions contain outcome claims with no evidence in the repository.
7. **Authentic people imagery does not exist.** No team or studio photos are present. Three stock photos (Unsplash and Pexels by filename) exist and must never be presented as staff.
8. **The current JavaScript weight already fills the proposed initial budget.** MEASURED NOW: the live `zero-too` bundle is 248,552 bytes gzip for JS and 9,326 bytes gzip for CSS, against a proposed 250 KB compressed budget for initial JS and CSS.

## 2. Audit scope

### Inspected

| Area | Method |
|---|---|
| Git state | `git rev-parse`, `git branch -vv`, `git for-each-ref`, `git worktree list`, `git status --porcelain=v1 -uall`, `git diff`, `git log --all`, `git ls-tree`, with `GIT_OPTIONAL_LOCKS=0` |
| Remote state | `git ls-remote --heads --tags origin` (no fetch); read-only GitHub REST via `gh api` (repository, branches, deployments, deployment statuses, hooks, environments) |
| Source | All client and server source at HEAD (`git show`/`git grep`) and in the working tree |
| Dependencies | `client/package.json`, `client/package-lock.json`, `Server/package.json`, installed versions read from `node_modules/<pkg>/package.json` only |
| Assets | 49 media files under `client/public`, `client/src/assets`, `client/docs`, `docs`: size, SHA-256, ffprobe dimensions, codec, alpha, duration; SVG viewBox and embedded raster detection |
| Documentation | SHA-256 comparison of the spec copy, the pack copy and the zip copy; all 21 pack files compared with the zip |
| Live sites | Passive `GET` of `https://zero-too.vercel.app/`, `https://zeroto-eg.vercel.app/`, `https://zero-to.vercel.app/`, `https://zero-to.vercel.app/Api/v1`, deep links, and the hashed JS and CSS bundles |
| Vercel | Read-only `list_teams` and `list_projects` for the accessible team |

### Not performed

| Item | Reason | Status |
|---|---|---|
| Builds, dev servers, Lighthouse, FPS, LCP measurement | Forbidden in Phase 01 (artifacts and processes) | NOT VERIFIED — REQUIRES SEPARATE AUTHORIZATION |
| POST to the contact API, form submission, email | Forbidden | NOT VERIFIED — REQUIRES SEPARATE AUTHORIZATION |
| Runtime logs, environment variables, Git settings of `zero-tos-projects` | No access to that Vercel team | NOT VERIFIED — REQUIRES SEPARATE AUTHORIZATION |
| Visual review of every image and of the vector logo rendering | Metadata collected; visual review not done | PARTIALLY VERIFIED |
| Online re-verification of external package compatibility and licences | Recorded from maintainer documentation as known; not re-checked online | INFERRED |
| Licence status of backgrounds, stock photos, video, pricing art | No licence records exist in the repository | NOT VERIFIED — owner input |

## 3. Existing architecture (verified)

### Committed baseline (`518bc68`)

- Entry: `client/index.html` loads five Google Font families (Boldonse, Caveat, Funnel Sans, Roboto, Tangerine) and `/src/main.jsx`.
- `client/src/main.jsx` renders `<App />` in `StrictMode`.
- `client/src/App.jsx` (HEAD):
  - imports `Swiper` and `SwiperSlide` (line 1)
  - waits for `window.load` (line 40) with a timer (line 31)
  - shows `<Loading />` (line 86) and `<Intro startIntro>` (line 87)
  - renders a vertical Swiper (lines 94-154: `direction="vertical"` line 109, `speed={1100}` line 111, `mousewheel` line 112) with slides Home, About, Philosophy, LatestProjects, Services, Contact; Pricing is commented out (lines 148-150)
- Intro (`client/src/components/intro/intro.jsx`): zoom delay 4.5 s (line 82), removal after 8.3 s (line 62), an infinite ring animation (line 30).
- Home (`client/src/components/home/Home.jsx` at HEAD): autoplay looping `home_video.mp4` (lines 76-82), `BubblesScreenSaver` (line 93), commented-out canvas code (lines 8-60), title "THIS IS OUR WORLD" (line 111).
- `BubblesScreenSaver.jsx`: 70 particles (line 22) updated by `setInterval` every 16 ms (lines 62, 87).
- Contact (`client/src/components/contactUS/ContactUs.jsx` at HEAD): Formik + Yup, `axios.post("https://zero-to.vercel.app/Api/v1/sendMessage")` (lines 46-47), `.catch((error) => {})` swallows errors (line 68), `resetForm()` runs before the response (line 69).
- No routing, no global state, no error boundaries, no reduced-motion rules, no code splitting.

### Uncommitted redesign (working tree)

- `client/index.html`: meta description, theme colour, preloads of the two sculpture images, no external fonts.
- `client/src/App.jsx` (24 lines): skip link, `Header`, `<main>` with Home, LatestProjects, AboutUs (contains OurPhilosophy), Services, ContactUs, then `Footer`.
- `Home.jsx`: `useScrollScene` (lines 6-77) drives a CSS variable `--progress` with `requestAnimationFrame`, `IntersectionObserver`, and a still mode triggered by `prefers-reduced-motion`, `max-height: 540px`, Save-Data, `deviceMemory <= 2` or `hardwareConcurrency <= 2` (line 43). The showreel video is created only when the dialog opens (line 128).
- `LatestProjects.jsx`: lazy images gated by an `IntersectionObserver` with `rootMargin: "300px 0px"`; data in the new `projects.js`.
- `Services.jsx`: six `<details name="service">` disclosures.
- `ContactUs.jsx`: native form, `fetch` to `VITE_CONTACT_ENDPOINT` or the production URL (line 3), double-submit guard (line 11), reset only after `status === "success"` (lines 24-29), `role="status"` feedback (line 55).
- `index.css`: local `@font-face` (DM Sans, Instrument Serif), tokens `--ink: #0b0c12`, `--paper: #f4f3ef`, `:focus-visible` (line 35), `prefers-reduced-motion: reduce` block (line 224).
- Orphaned files still present but not imported: `theme.jsx`, `style.css`, `App.css`, `Pricing.jsx` (+ `pricing.css`), `header.css`, `header.scss`, `footer.css`, `aboutUs.css`, `latestProjects.css`.

### Backend (`Server/`, identical at HEAD and in the working tree)

- Express 5 app (`Server/app.js`), Vercel serverless entry (`Server/api/index.js`), local entry (`Server/server.js`), Mongoose model (`Server/Models/mesagesModel.js`), Nodemailer Gmail transport (`Server/utils/email.js`), `Server/vercel.json` routing everything to `api/index.js`.
- Full contact flow analysis: [V3-IMPLEMENTATION-RISKS.md](V3-IMPLEMENTATION-RISKS.md), section 4.

## 4. Major blockers

These block later phases, not Phase 02 itself.

| Blocker | Affects | Owner action |
|---|---|---|
| No access to Vercel team `zero-tos-projects`; Git-linked previews will fire on V3 pushes | Phase 02 deployment isolation | Grant access, or decide how previews for the V3 branch are disabled or redirected |
| Production contact API returns 500 (database connection) | Live business leads; Phase 09 | Authorize a separate investigation of runtime logs and database configuration |
| No confirmed vector logo master or brand colour specification | Phase 03 Living Zero | Confirm the master logo file and its colours |
| Campaign source material missing | Phase 06 Decode layers | Supply layered sources, approved names, and any proof for results |
| No authentic team or studio photography | Phase 08 | Supply photos, or approve an approach without people |
| Asset licences undocumented | All visual phases | Supply licence records or approve replacement |

## 5. Overall technical readiness

| Area | Readiness | Basis |
|---|---|---|
| Frontend platform | Ready for a Phase 02 foundation | React 18.3.1 and Vite 6.3.5 installed (VERIFIED); the approved 3D stack has a React 18 line (R3F 8, Drei 9; INFERRED) |
| Frontend V3 systems | Not present | No 3D, GSAP, routing in use, state store, hold interactions, error boundaries or tests (VERIFIED) |
| Backend | Not ready | Production 500 (MEASURED NOW); no staging isolation; validation defects (VERIFIED, static) |
| Assets | Low | Vector logo and one final artwork per campaign only |
| Content | Partial | Original copy exists; outcome claims unverified; team, contact and campaign data missing |
| Architecture | Greenfield for V3 | Some accessibility and adaptive-gating patterns in the redesign are reusable |

**Recommendation:** READY WITH DOCUMENTED CONDITIONS for Phase 02 approval. The recommended base is `main` at `518bc6898e04b1297e01b6b9b53155fce294c52f`, using strategy Option C (see [V3-STARTING-STRATEGY.md](V3-STARTING-STRATEGY.md)).

## 6. Limitations of this audit

- The `zero-tos-projects` Vercel team could not be inspected. Branch-to-deployment mappings for it come only from GitHub's deployments API.
- No current LCP, INP, CLS or FPS values exist. Only transfer sizes were measured.
- External compatibility and licence statements are INFERRED and must be re-verified at Phase 02 install time.
- The vector logo was confirmed as vector data but not rendered and reviewed visually.
- The reverse check for broken references (code pointing at missing files) was only partially performed.
- The first attempt at the initial-state fingerprint failed on file names containing spaces. It was redone before any non-Git inspection, and that corrected snapshot is the one compared with the final state.
