# Phase 02.0 — Selective cleanup inventory

Every modified, deleted and untracked project file is listed below. Each one was classified after inspecting its contents, imports, asset references and runtime relationships.

**Classifications:**

- KEEP
- RESTORE ORIGINAL
- REMOVE
- REPLACE IN FUTURE PHASE
- DEFER
- NEEDS OWNER REVIEW

**Backup:** every item marked "✓" is recoverable from `C:\workspace\zero-to-backups\phase-02.0\20261211-204223\`, which passed restoration verification. Tracked originals are also recoverable from commit `518bc68`.

**Approach taken (Option C):**

1. The committed original is the reproducible base.
2. The redesign's lean, dependency-free application shell is retained as a **temporary baseline**, because it carries the accessibility, contact-form and lazy-loading improvements.
3. Every piece of conflicting redesign material was removed or replaced with the original committed content.
4. Nothing in the retained baseline is presented as approved V3 design.
5. The retained baseline must not be mistaken for the V3 Hero, typography, layout or scroll engine.

**No destructive bulk operation was used.** There was no `reset --hard`, `clean`, or whole-tree restore. Changes were made file by file:

- `Write`/`Edit` for content
- `rm` of individually named, backed-up files
- one `git restore --worktree -- client/README.md`

## 1. Modified tracked files (13)

| Path | Existing state | Purpose | Design compatibility (Phase 00) | Technical compatibility | Decision | Reason / evidence | Backup | Action performed |
|---|---|---|---|---|---|---|---|---|
| `client/index.html` | Modified | Document head | Redesign preloaded the AI sculpture and added redesign marketing copy as meta description; removed external Google Fonts | Preloads pointed at files being removed | KEEP (structure) + RESTORE ORIGINAL (title) | Sculpture is not eligible (R06). Meta description is unapproved copy. Removing external fonts and fixing the icon MIME type are harmless improvements. | ✓ | Kept `lang`, viewport, theme colour, `image/svg+xml` icon, no external fonts. Restored title `Zero-To`. Removed both sculpture preloads and the meta description (SEO metadata belongs to Phase 13). |
| `client/src/App.jsx` | Modified | App shell | Semantic shell (skip link, `header`/`main`/`footer`) is compatible; Swiper shell removed | Imports only retained components | KEEP | Semantic shell and skip link are accessibility improvements to preserve (§9.1) | ✓ | Skip link now targets `#main` ("Skip to main content"); `<main id="main">` |
| `client/src/index.css` | Modified | All styles | Contained DM Sans / Instrument Serif `@font-face` (not V3 typography) and the CSS-only cinematic scroll scene (`--progress`, sculpture, proof stack, scene rail) | Scroll-scene rules only served the removed hero | KEEP (base, a11y) + REMOVE (fonts, scroll scene) | Typography and the CSS scroll concept must not be adopted (§10) | ✓ | Removed `@font-face`, `em` serif, all hero scroll-scene rules and the now-empty reduced-motion block. System font stack. Kept `:focus-visible`, skip link, header/menu, cards, services, form, footer and the reduced-motion gating of sticky cards. Added minimal static `.hero` rules and adjusted heading sizes for the original copy. |
| `client/src/components/home/Home.jsx` | Modified | Hero | "From zero to impact." conflicts with **FROM ZERO. TO EVERYTHING.**; AI sculpture conflicts with 00.6; CSS scroll scene is not the V3 engine | `useScrollScene` was coupled to the sculpture and proof stack | REPLACE IN FUTURE PHASE (Hero = Phase 04); interim: original title | Building the new Hero is out of scope. The original committed hero title is "THIS IS OUR WORLD" (`Home.jsx:111` at HEAD). | ✓ | Rewritten as a static temporary hero: original vector logo, original title, "Explore our work" link, on-demand showreel dialog (video created only when opened). Removed sculpture, proof stack, scene rail, deck copy and `useScrollScene`. Adaptive-gating logic documented in `PRESERVED-IMPROVEMENTS.md`. |
| `client/src/components/header/Header.jsx` | Modified | Navigation | Accessible menu is a basis for the future Navigation Dimension | No dependencies | KEEP | Escape, outside click, `aria-expanded`, `aria-controls`, focus return (§9.1) | ✓ | Labels changed to the original section names ("Latest Projects", "About Us", "Services", "Philosophy", "Contact") instead of redesign copy |
| `client/src/components/footer/Footer.jsx` | Modified | Footer | Real social links only; no `#` placeholders (spec §7) | None | KEEP | Removes the HEAD placeholder WhatsApp/TikTok links | ✓ | None |
| `client/src/components/LatestProjects/LatestProjects.jsx` | Modified | Campaign list | Editorial card layout is **temporary**, not V3 Projects | Lazy IntersectionObserver loading | KEEP (logic) + RESTORE ORIGINAL (heading) | Lazy loading is a preserved improvement (§9.2). "Selected work." / "Four campaigns from the studio." / sector labels are unapproved copy. | ✓ | Heading restored to "Latest Projects"; removed redesign subheading and sector labels; CTA text "Contact us" |
| `client/src/components/aboutUs/AboutUs.jsx` | Modified | About | "Inside Zero To." and new studio copy unapproved | Imports `OurPhilosophy` | RESTORE ORIGINAL | Original heading and body at HEAD `AboutUs.jsx:7,118-130` | ✓ | Restored "Discover The Journey Behind Our Brand" and the three original paragraphs verbatim |
| `client/src/components/OurPhilosophy/OurPhilosophy.jsx` | Modified | Philosophy | "Our clients are our partners." conflicts with the original | None | RESTORE ORIGINAL | Original heading "Our Customers Are Our Partners" and vision/mission at HEAD `OurPhilosophy.jsx:6,120-132` | ✓ | Restored heading and the vision and mission paragraphs verbatim (including the original `&lsquo;`) |
| `client/src/components/Servecies/Services.jsx` | Modified | Services | `<details>` gives an accessible no-hold reading path; rewritten descriptions unapproved | None | KEEP (disclosure pattern) + RESTORE ORIGINAL (copy) | Original titles/descriptions at HEAD `Services.jsx:8-51` | ✓ | Restored six original titles and descriptions (one leading space trimmed); heading "Our Services"; removed "Capabilities / What we do." |
| `client/src/components/contactUS/ContactUs.jsx` | Modified | Contact form | Guard, success-only reset and status region match spec §7 | Native `fetch`; endpoint from `VITE_CONTACT_ENDPOINT` or the existing production URL | KEEP | Preserved improvements (§9.3). Server untouched. No request sent. | ✓ | Heading restored to the original "Contact Form"; field labels restored to the original "Name", "Email", "Phone Number", "Your Message" (with "optional, Egyptian mobile" hint); removed redesign lead copy; network-error text no longer says "studio" |
| `client/src/components/Pricing/Pricing.jsx` | Modified (1 line: unused `idx` removed) | Disabled pricing slides (orphaned) | Pricing is outside V3 scope (owner decision pending) | Imports Swiper and MUI; not imported by the app; scanned by ESLint | KEEP (the one-line change) + DEFER (file) | The change is what lets `npm run lint` pass. The file itself is original content kept for the pricing decision. | ✓ | None |
| `client/README.md` | Modified (Arabic redesign report) | Documentation | Describes the redesign (AI sculpture, "From zero to impact.") as the site | — | RESTORE ORIGINAL + preserve historical copy | Keeping it as the client README would misdescribe the baseline. Its findings and measurements must be preserved (§9.2). | ✓ | Byte-identical copy saved as `docs/history/previous-redesign-2026-12-11/README-ar.md` (with `NOTE.md`); `client/README.md` restored to HEAD with `git restore --worktree` |

## 2. Deleted tracked files (8)

| Path | Existing state | Purpose (HEAD) | Design compatibility | Technical compatibility | Decision | Reason / evidence | Backup | Action |
|---|---|---|---|---|---|---|---|---|
| `client/src/components/Loading/Loading.jsx`, `Loading.css` | Deleted | `window.load` loading screen with quotes | To be replaced by the V3 Intro (00.7) | Imported only by the HEAD `App.jsx`, which is replaced | REMOVE (keep deletion) | Restoring would bring back MUI/framer usage and the forced wait | ✓ (`deleted-from-head/`, commit 518bc68) | Deletion kept |
| `client/src/components/intro/intro.jsx`, `intro.css`, `LogoIntro.jsx`, `logo.jsx` | Deleted | 8.3 s framer-motion intro | REPLACE IN FUTURE PHASE (Phase 04 Birth of ZERO) | Not imported by the retained app | REMOVE (keep deletion) | Fixed 8.3 s delay; not V3 | ✓ | Deletion kept |
| `client/src/components/home/BubblesScreenSaver.jsx`, `.css` | Deleted | 70 DOM bubbles updated every 16 ms | Not reusable (Phase 01 §2) | Not imported | REMOVE (keep deletion) | Performance cost; replaced by a GPU particle system later | ✓ | Deletion kept |

## 3. Untracked files (50)

| Path | Purpose | Referenced by retained code? | Decision | Reason | Backup | Action |
|---|---|---|---|---|---|---|
| `client/src/components/LatestProjects/projects.js` | Campaign data | Yes | KEEP (content restored) | Data shape is a seed for the Content Contract | ✓ | Original names and descriptions restored with unsupported outcome clauses removed (see §4); sector labels removed; neutral alt text |
| `client/src/assets/campaigns/estate.webp`, `aghnam.webp`, `efreshha.webp`, `monstel.webp` | 760² WebP thumbnails of the original artwork | Yes | KEEP | Proven optimized derivatives (§9.2, §12) | ✓ | Committed |
| `client/src/assets/campaign-preview.webp` | 340² Royal Tower crop | No (only the removed proof stack used it) | DEFER | Potentially useful derivative; unreferenced assets are deferred, not deleted (§12) | ✓ | Committed unreferenced; not bundled (not imported) |
| `client/src/assets/zero-sculpture-1040.webp`, `zero-sculpture-560.webp` | AI-generated hero sculpture | No (after hero cleanup) | REMOVE | Conflicts with 00.6 (Living Zero must derive from the logo) | ✓ | Deleted from the workspace |
| `client/src/assets/fonts/dm-sans-latin.woff2`, `instrument-serif-italic.woff2` | Redesign typography | No (after CSS cleanup) | REMOVE | Not V3 typography candidates (§10); V3 fonts chosen in Phase 02.2/03 | ✓ | Deleted |
| `client/public/licenses/DM-Sans-OFL.txt`, `Instrument-Serif-OFL.txt` | Licences for the removed fonts | No | REMOVE | Only meaningful with the fonts | ✓ | Deleted together with the fonts |
| `client/docs/desktop.webp`, `mobile.webp`, `original-sections.webp`, `scroll.webp` | Screenshots used by the redesign README | Only by that README | KEEP as history (moved) | Documentation of earlier states, including the original site | ✓ | Moved byte-identical to `docs/history/previous-redesign-2026-12-11/docs/` |
| `AGENTS.md` | Agent rules | — | KEEP (updated) | Aligned with the repository amendment (§16.5) | ✓ (original version) | Updated and committed |
| `CLAUDE.md` | `@AGENTS.md` import | — | KEEP | Verified correct; unchanged | ✓ | Committed unchanged |
| `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md` | Master spec | — | KEEP | Byte-identical (`093d1c73…7d61`) | ✓ | Committed unchanged |
| `docs/phases/phase-01/*.md` (9) | Phase 01 reports | — | KEEP | Accepted reports, unmodified | ✓ | Committed unchanged |
| `ZERO-TO-V3-PHASE-00-AGENT-PACK/` (21 files: spec copy, Arabic historical review, 19 KPR screenshots) | Creative reference pack | No | KEEP LOCAL, never commit | Third-party KPR media and a duplicate spec must not enter the public repository (§12) | ✓ | Left in place; added to `.gitignore` |
| `ZERO-TO-V3-PHASE-00-AGENT-PACK.zip` | Archive of the pack | No | REMOVE | Exact duplicate of the folder (21/21 identical, re-verified) | ✓ | Deleted from the workspace; ignore pattern added |

## 4. Content cleanup (original copy, unsupported claims)

| Campaign | Original HEAD description | Retained description | Removed (needs owner evidence) |
|---|---|---|---|
| IDEA ESTATE (Royal Tower) | "High-impact visual campaign for IDEA ESTATE’s Royal Tower, emphasizing luxury living, flexible payments, and investment value — driving strong engagement and qualified leads." | Same, ending after "investment value." | "— driving strong engagement and qualified leads" |
| Aghnam Aldera | "Tasty visuals and bold branding for Aghnam Al-Deira, highlighting premium meats and irresistible flavor — boosting customer appetite, engagement, and daily orders." | Same, ending after "irresistible flavor." | "— boosting customer appetite, engagement, and daily orders" |
| efreshha w farfeshha | "A relaxed, fun campaign for Efreshhaa w Farfeshhaa, highlighting stress-free online shopping with bold visuals, smart copy, and instant access via QR and mobile UI." | Unchanged | — |
| monstel | "A creative hair growth campaign for Monstel Oil, highlighting real regrowth results with a visual concept that blends nature, care, and powerful transformation." | "A creative hair growth campaign for Monstel Oil, with a visual concept that blends nature, care, and powerful transformation." | "highlighting real regrowth results" (health-adjacent claim) |

No replacement claims were written.

The historical full descriptions remain in:

- `docs/phases/phase-01/CONTENT-INVENTORY.md`
- commit 518bc68
- the backup

### NEEDS OWNER REVIEW

The following are retained exactly as original copy but flagged:

- "High-impact" (Royal Tower)
- "proven content strategy" (Social Media)
- "will make your brand stand out in the market" (Branding)
- the Creative / Media / Marketing definition mismatches
- canonical campaign spellings ("Aghnam Aldera" vs "Al-Deira"; "efreshha w farfeshha" vs "Efreshhaa w Farfeshhaa"; "monstel" vs "Monstel Oil")

These are not presented as verified. They are not final V3 publishable copy.

### Interface text

Short interface labels (for example "Explore our work", "Play showreel", "Contact us", "Send message", status messages) are functional labels, not business claims.

## 5. Other changes

| Path | Change | Reason |
|---|---|---|
| `.gitignore` | Added `/ZERO-TO-V3-PHASE-00-AGENT-PACK/` and `/ZERO-TO-V3-PHASE-00-AGENT-PACK.zip`; the previous last line `codes ` now ends with a newline | Keep third-party reference media out of the public repository while keeping the pack available locally |
| `docs/history/previous-redesign-2026-12-11/` | New: `README-ar.md`, `NOTE.md`, four screenshots | Preserved historical documentation |
| Orphaned tracked files not imported by the app (`src/theme.jsx`, `src/style.css`, `src/App.css`, `Pricing/pricing.css`, `header/header.css`, `header.scss`, `header.css.map`, `footer/footer.css`, `aboutUs/aboutUs.css`, `LatestProjects/latestProjects.css`) | **No change: DEFER** | Original committed code; removing it now gains nothing and should happen with the legacy-dependency removal in Phase 02.1 |
| Tracked brand, campaign, background, pricing, stock, video assets in `client/public` and `client/src/assets` | **No change** | Protected original material (§12); `Zero-To-logoWhite.svg` and `Zero-To-logo-wos.svg` untouched |
| `Server/**` | **No change** | Backend freeze (§14) |
| `client/package.json`, lockfiles, `vite.config.js`, `eslint.config.js` | **No change** | Dependency freeze (§13) |

## 6. Totals

| Outcome | Files |
|---|---|
| Preserved/kept in the repository (incl. committed new files) | 11 modified source files kept with edits; 5 campaign thumbnails/preview; `projects.js`; `AGENTS.md`; `CLAUDE.md`; spec; 9 Phase 01 reports |
| Restored to original | `client/README.md` (whole file); original copy restored inside 6 component files |
| Removed from the workspace (all backed up) | 7 untracked files: 2 sculpture images, 2 fonts, 2 licences, 1 zip. Plus 8 tracked deletions kept. |
| Moved (history) | 4 screenshots + 1 README copy |
| Deferred | `campaign-preview.webp`, `Pricing.jsx` file, 10 orphaned tracked files, agent pack (local only) |
| Needs owner review | Flagged copy and spellings in §4; pricing in or out |
