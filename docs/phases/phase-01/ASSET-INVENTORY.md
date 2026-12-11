# ZERO-TO V3 — Phase 01 Asset Inventory

Audit date: 2026-12-11. Evidence labels are defined in [PHASE-01-AUDIT-REPORT.md](PHASE-01-AUDIT-REPORT.md).

## 1. Method and scope

- Directories: `client/public`, `client/src/assets`, `client/docs`, `docs` (working tree of `C:/workspace/zero-to`).
- Extensions: png, jpg, jpeg, webp, gif, svg, mp4, webm, mov, mp3, wav, ogg, woff, woff2, ttf, otf, glb, gltf, hdr, exr, pdf, ico, avif.
- Metadata: byte size from the file system; SHA-256 (first 12 hex shown); dimensions, codec, pixel format (alpha), duration and audio presence from `ffprobe`; SVG `viewBox` and the presence of embedded `<image>` rasters from the file text.
- References: each file name was searched in `client/src` and `client/index.html` in the working tree (excluding the assets folder itself) and at HEAD (`git grep HEAD`).
- Excluded: `ZERO-TO-V3-PHASE-00-AGENT-PACK/` (19 KPR reference screenshots and one text file, inspiration only, never to be reused) and `node_modules`.
- Nothing was converted, resized, compressed, renamed, deleted or downloaded.

Status: **complete for the audited scope** (all 49 files listed below). Visual review of each image was not performed (PARTIALLY VERIFIED).

## 2. Totals (VERIFIED)

- **49 files, 101,173,234 bytes (≈ 96.5 MiB)**
- **Exact duplicates by SHA-256: none**
- Glb, gltf, hdr, exr, audio files: **none exist**

### By format

| Format | Files | Bytes |
|---|---|---|
| SVG | 14 | 44,464,381 |
| JPG | 8 | 19,376,235 |
| PDF | 1 | 13,992,385 |
| PNG | 4 | 11,960,485 |
| MP4 | 1 | 6,156,423 |
| JPEG | 4 | 3,021,639 |
| WebP | 15 | 2,142,626 |
| WOFF2 | 2 | 59,060 |

### By category

| Category | Files | Bytes |
|---|---|---|
| Brand and logo files | 10 | 48,890,606 |
| Pricing art and plans PDF | 5 | 22,854,354 |
| Stock photos | 3 | 12,399,965 |
| Section backgrounds | 5 | 6,839,649 |
| Video | 1 | 6,156,423 |
| Campaign artwork | 10 | 3,398,009 |
| Redesign screenshots (documentation) | 4 | 265,990 |
| Service icons | 6 | 160,852 |
| AI-generated hero sculpture | 2 | 80,444 |
| Unknown ("magic eyes") | 1 | 67,882 |
| Fonts | 2 | 59,060 |
| **Total** | **49** | **101,173,234** |

### Largest files

| Rank | File | Bytes |
|---|---|---|
| 1 | `client/src/assets/Zero-To Plans.pdf` | 13,992,385 |
| 2 | `client/src/assets/Zero-To logo.svg` | 13,031,900 |
| 3 | `client/src/assets/Zero-To2.svg` | 13,031,148 |
| 4 | `client/src/assets/Zero-To.svg` | 13,016,657 |
| 5 | `client/public/home_video.mp4` | 6,156,423 |
| 6 | `client/src/assets/Zero-To (1).svg` | 4,490,683 |
| 7 | `client/src/assets/pexels-alex-andrews-271121-816608.jpg` | 4,441,851 |
| 8 | `client/src/assets/jeremy-thomas-E0AHdsENmDg-unsplash.jpg` | 4,132,333 |
| 9 | `client/src/assets/max-mckinnon-c9OCWLka764-unsplash.jpg` | 3,825,781 |
| 10 | `client/src/assets/Zero-To.png` | 3,367,793 |

## 3. Complete inventory

Columns: **Git** T = tracked, U = untracked. **HEAD** / **WT** = referenced by committed code / by working-tree code. **Raster-SVG** = an SVG file whose content is an embedded PNG, not vector paths.

### 3.1 Brand and logo

| Path | Bytes | Dims / viewBox | Alpha | Type | Git | HEAD | WT | SHA-256 (12) | Purpose / notes | Classification |
|---|---|---|---|---|---|---|---|---|---|---|
| `client/public/Zero-To-logoWhite.svg` | 1,794 | vb 0 0 841.89 1119.76 | Y | Vector paths | T | ✓ | ✓ favicon, header (`Header.jsx:31`) | 8f2eb699b161 | Original logo, white. Contains a `<defs>` path `SVGID_1_` and a hidden-layer style with fill `#03c7c7`. | READY TO REUSE |
| `client/public/Zero-To-logo-wos.svg` | 1,794 | vb 0 0 841.89 1119.76 | Y | Vector paths | T | ✓ (`Loading.jsx:88`, `intro.jsx:137`, `style.css:112,186`) | Only in the orphaned, unimported `src/style.css` | 9b87cfd5446b | Logo variant; same size, different content hash | READY TO REUSE |
| `client/public/Zero-To-logo.svg` | 245,460 | vb 0 0 102.96 132.48 | Y | Raster-SVG | T | ✓ (`BubblesScreenSaver.jsx:56`) | — | c7bad4263234 | Logo raster inside SVG | NEEDS HIGHER QUALITY SOURCE |
| `client/public/Zero-v.svg` | 484,093 | vb 0 0 597.12 168.48 | Y | Raster-SVG | T | ✓ (`Header.jsx:166`) | — | 47d03e03d335 | Wordmark raster inside SVG | NEEDS HIGHER QUALITY SOURCE |
| `client/src/assets/Zero-To logo.svg` | 13,031,900 | vb 0 0 841.89 1119.76 | Y | Raster-SVG (embedded PNG + 6 shapes) | T | — | — | 3bd84793b4b6 | Large logo master candidate | NEEDS ART DIRECTION REVIEW |
| `client/src/assets/Zero-To.svg` | 13,016,657 | vb 0 0 841.89 1119.76 | Y | Raster-SVG (embedded PNG + 8 shapes) | T | — | — | 4b244f0fbdcb | Large logo variant | NEEDS ART DIRECTION REVIEW |
| `client/src/assets/Zero-To2.svg` | 13,031,148 | vb 0 0 1119.76 841.89 | Y | Raster-SVG (embedded PNG + 6 shapes) | T | — | — | dba6310ee280 | Landscape logo variant | NEEDS ART DIRECTION REVIEW |
| `client/src/assets/Zero-To (1).svg` | 4,490,683 | vb 0 0 564.24 1113.12 | Y | Raster-SVG | T | — | — | bfcdf25a540d | Narrow logo variant | NEEDS ART DIRECTION REVIEW |
| `client/src/assets/Zero-To.png` | 3,367,793 | 2351×4638 | Y | PNG | T | — | — | 8f3f9b730743 | High-resolution logo raster | REUSE AFTER OPTIMIZATION |
| `client/src/assets/Zero-To-_2_.webp` | 1,219,284 | 2631×3499 | Y | WebP | T | — | — | 0f2cf0fd0544 | High-resolution logo raster | REUSE AFTER OPTIMIZATION |

Near-duplicates (INFERRED, not verified): the three ~13 MB SVGs likely wrap the same or similar rasters in different frames. Their hashes differ.

### 3.2 Campaign artwork

| Path | Bytes | Dims | Alpha | Git | HEAD | WT | SHA-256 (12) | Campaign | Classification |
|---|---|---|---|---|---|---|---|---|---|
| `client/public/project1.jpeg` | 598,561 | 1600×1600 | N | T | ✓ (`LatestProjects.jsx:24`) | — | 826461957ece | Royal Tower — Idea Estate | REUSE AFTER OPTIMIZATION |
| `client/public/project1.webp` | 80,418 | 1080×1079 | Y | T | — | — | 356c6f83e2df | Unknown; name suggests Royal Tower | NOT VERIFIED |
| `client/public/project2aghnam.jpeg` | 848,883 | 1600×1600 | N | T | ✓ (`:30`) | — | a76f13cb5b37 | Aghnam Aldera | REUSE AFTER OPTIMIZATION |
| `client/public/project3.jpeg` | 1,106,854 | 2560×2560 | N | T | ✓ (`:36`) | — | b7f25169fa9e | Efreshha w Farfeshha | REUSE AFTER OPTIMIZATION |
| `client/public/project4.jpeg` | 467,341 | 1600×1600 | N | T | ✓ (`:42`) | — | dd44eca1a619 | Monstel | REUSE AFTER OPTIMIZATION |
| `client/src/assets/campaigns/estate.webp` | 67,794 | 760×760 | N | U | — | ✓ (`projects.js:1`) | f047c4ffd04f | Royal Tower — Idea Estate | READY TO REUSE (thumbnail only) |
| `client/src/assets/campaigns/aghnam.webp` | 88,658 | 760×760 | N | U | — | ✓ (`projects.js:2`) | 6b798a667c9c | Aghnam Aldera | READY TO REUSE (thumbnail only) |
| `client/src/assets/campaigns/efreshha.webp` | 56,578 | 760×760 | N | U | — | ✓ (`projects.js:3`) | fbb09f38c117 | Efreshha w Farfeshha | READY TO REUSE (thumbnail only) |
| `client/src/assets/campaigns/monstel.webp` | 64,904 | 760×760 | N | U | — | ✓ (`projects.js:4`) | 54a2ce3460e0 | Monstel | READY TO REUSE (thumbnail only) |
| `client/src/assets/campaign-preview.webp` | 18,018 | 340×340 | N | U | — | ✓ (`Home.jsx:4`) | c78ddbbdd9ca | Royal Tower crop | READY TO REUSE (thumbnail only) |

The `old-zeroto` branch holds additional WebP versions and an owner-supplied replacement image for Efreshhaa (`project3.webp`, commit `e0417c0`). Those belong to the frozen legacy branch and are not in this inventory.

### 3.3 Hero, video and AI imagery

| Path | Bytes | Dims | Alpha | Git | HEAD | WT | SHA-256 (12) | Notes | Classification |
|---|---|---|---|---|---|---|---|---|---|
| `client/public/home_video.mp4` | 6,156,423 | 1280×720 h264, 23.2 s, no audio track | — | T | ✓ autoplay + loop (`Home.jsx:76-82` at HEAD) | ✓ on demand only (`Home.jsx:128`, `preload="metadata"`) | 6ee9b6c394cb | Agency work montage. Source and rights undocumented. | NEEDS LICENSE VERIFICATION; REUSE AFTER OPTIMIZATION |
| `client/src/assets/zero-sculpture-1040.webp` | 59,220 | 1040×1040 | N | U | — | ✓ (`Home.jsx:2`, `index.html:11`) | 740d38c44c81 | AI-generated (ImageGen), per `client/README.md` | NEEDS ART DIRECTION REVIEW. Not a Living Zero basis. |
| `client/src/assets/zero-sculpture-560.webp` | 21,224 | 560×560 | N | U | — | ✓ (`Home.jsx:3`, `index.html:10`) | f28722cb5745 | AI-generated mobile version | NEEDS ART DIRECTION REVIEW |

### 3.4 Section backgrounds

| Path | Bytes | Dims | Git | HEAD | WT | SHA-256 (12) | Section | Classification |
|---|---|---|---|---|---|---|---|---|
| `client/public/backGroundAbout1.jpg` | 705,793 | 4800×2700 | T | ✓ | — | f5cd239125ed | About (space) | NEEDS LICENSE VERIFICATION |
| `client/public/backgroundPhio-min.jpg` | 2,333,760 | 7857×7462 | T | ✓ | — | 1fa3db076352 | Philosophy (nebula) | NEEDS LICENSE VERIFICATION |
| `client/public/backgroundContact-min.jpg` | 2,681,310 | 6767×4514 | T | ✓ | — | e88ee71222ef | Contact (night sky) | NEEDS LICENSE VERIFICATION |
| `client/public/latestProjects.jpg` | 986,130 | 4096×3112 | T | ✓ | — | f4535c46e051 | Latest projects | NEEDS LICENSE VERIFICATION |
| `client/public/backGroundServices.webp` | 132,656 | 3000×2000 | T | ✓ | — | dbf4d59f6986 | Services | NEEDS LICENSE VERIFICATION |

V3 relevance: these are generic space imagery tied to the old design. They are unlikely to fit the approved Chromatic Multiverse art direction.

### 3.5 Service icons

| Path | Bytes | viewBox | Git | HEAD | WT | SHA-256 (12) | Service | Classification |
|---|---|---|---|---|---|---|---|---|
| `client/public/servIocnWeb.svg` | 30,625 | 0 0 20.8 27.1 | T | ✓ | — | 3a2a1e337523 | Web Development | REUSE AFTER OPTIMIZATION |
| `client/public/servIocnBrand.svg` | 30,683 | 0 0 32.8 25.6 | T | ✓ | — | 2e781a87dc35 | Branding | REUSE AFTER OPTIMIZATION |
| `client/public/servIocnSocial.svg` | 31,747 | 0 0 27 26.8 | T | ✓ | — | 220060dde984 | Social Media | REUSE AFTER OPTIMIZATION |
| `client/public/servIocnCreative.svg` | 6,612 | 0 0 19.6 24.4 | T | ✓ | — | bc27f368402f | Creative | REUSE AFTER OPTIMIZATION |
| `client/public/servIocnMedia.svg` | 30,305 | 0 0 26.3 26.1 | T | ✓ | — | 944c3f628bdf | Media | REUSE AFTER OPTIMIZATION |
| `client/public/servIocnMarket.svg` | 30,880 | 0 0 22.6 29.1 | T | ✓ | — | dbc18ad0e2b1 | Marketing | REUSE AFTER OPTIMIZATION |

All six are true vectors (9–14 shapes each). File names contain the typo "Iocn".

### 3.6 Pricing

| Path | Bytes | Dims | Alpha | Git | HEAD | WT | SHA-256 (12) | Classification |
|---|---|---|---|---|---|---|---|---|
| `client/public/MoonPricing.png` | 3,037,581 | 2132×2047 | Y | T | ✓ (Pricing, disabled slide) | ✓ (orphan `Pricing.jsx`) | 5294af4620c2 | NEEDS LICENSE VERIFICATION |
| `client/public/marsPricing.png` | 2,588,334 | 1665×1669 | Y | T | ✓ | ✓ (orphan) | 47edd746d639 | NEEDS LICENSE VERIFICATION |
| `client/public/jubiterpricing.png` | 2,966,777 | 1721×1730 | Y | T | ✓ | ✓ (orphan) | fe70416e50cf | NEEDS LICENSE VERIFICATION |
| `client/public/PricingbackG.jpg` | 269,277 | 2000×1086 | N | T | ✓ | ✓ (orphan) | 69e1d3933618 | NEEDS LICENSE VERIFICATION |
| `client/src/assets/Zero-To Plans.pdf` | 13,992,385 | — | — | T | — | — | 9de58af102a4 | NOT VERIFIED (content not opened); owner decision on pricing |

### 3.7 Stock photography

| Path | Bytes | Dims | Git | HEAD | WT | SHA-256 (12) | Classification |
|---|---|---|---|---|---|---|---|
| `client/src/assets/jeremy-thomas-E0AHdsENmDg-unsplash.jpg` | 4,132,333 | 5005×3417 | T | — | — | 577aacfe2cf4 | NEEDS LICENSE VERIFICATION. Must never be presented as the team. |
| `client/src/assets/max-mckinnon-c9OCWLka764-unsplash.jpg` | 3,825,781 | 6016×4000 | T | — | — | c54fffed8cc5 | same |
| `client/src/assets/pexels-alex-andrews-271121-816608.jpg` | 4,441,851 | 4041×6324 | T | — | — | 4658d069a769 | same |

Source attribution is inferred from file names only (Unsplash, Pexels). No licence record exists in the repository.

### 3.8 Fonts

| Path | Bytes | Git | WT | SHA-256 (12) | Licence | Classification |
|---|---|---|---|---|---|---|
| `client/src/assets/fonts/dm-sans-latin.woff2` | 36,932 | U | ✓ (`index.css:1-6`) | 9fea608a947e | SIL OFL 1.1 (`client/public/licenses/DM-Sans-OFL.txt`) | READY TO REUSE. Not a V3 candidate font. |
| `client/src/assets/fonts/instrument-serif-italic.woff2` | 22,128 | U | ✓ (`index.css:7-12`) | 5a51946dfffa | SIL OFL 1.1 (`client/public/licenses/Instrument-Serif-OFL.txt`) | READY TO REUSE. Not a V3 candidate font. |

The committed baseline loads Boldonse, Caveat, Funnel Sans, Roboto and Tangerine from Google Fonts (external; not stored in the repository).

### 3.9 Other

| Path | Bytes | Dims | Alpha | Git | HEAD | WT | SHA-256 (12) | Classification |
|---|---|---|---|---|---|---|---|---|
| `client/public/magic eyes.webp` | 67,882 | 1080×1080 | Y | T | — | — | d8cbd4926c68 | NOT VERIFIED (purpose unknown) |
| `client/docs/desktop.webp` | 42,094 | 1200×750 | N | U | — | README | 7a6bf81cf310 | Documentation only |
| `client/docs/mobile.webp` | 29,568 | 390×844 | N | U | — | README | ef815379a3a8 | Documentation only |
| `client/docs/original-sections.webp` | 145,684 | 1306×1230 | N | U | — | README | 1083a16c6933 | Documentation only |
| `client/docs/scroll.webp` | 48,644 | 1200×750 | N | U | — | README | 01c55ca102f3 | Documentation only |

## 4. Reference analysis

### Assets with no references found in the audited scope

These have no reference in `client/src` or `client/index.html`, at HEAD or in the working tree. That is **not** proof they are unused (they may be used outside the code, in documents or by the owner).

- `client/public/magic eyes.webp`
- `client/public/project1.webp`
- `client/src/assets/Zero-To logo.svg`, `Zero-To.svg`, `Zero-To2.svg`, `Zero-To (1).svg`, `Zero-To.png`, `Zero-To-_2_.webp`
- `client/src/assets/Zero-To Plans.pdf`
- The three stock photos

Referenced only by the uncommitted redesign's orphaned `Pricing.jsx`: the four pricing images.

### Broken local references

- None found among the inventoried files (every HEAD-referenced public asset exists).
- The reverse check (every path string in source resolved against the file system) was only partially performed: PARTIALLY VERIFIED.

### External asset dependencies

| Dependency | Where | Inspected |
|---|---|---|
| Google Fonts CSS and font files (`fonts.googleapis.com`, `fonts.gstatic.com`) | HEAD `client/index.html`; both live sites (MEASURED NOW) | Request URL only |
| `https://kprverse.com/` | Redesign `client/README.md` (reference link) | No (reference only, never to be copied) |
| Google Drive motion video | Redesign `client/README.md` | No (not downloaded) |
| Facebook and Instagram profile URLs | `Footer.jsx` | No (links, not assets) |

## 5. Historical asset check: `home_video.mp4`

| Fact | Evidence label |
|---|---|
| Exists at `client/public/home_video.mp4`, 6,156,423 bytes, 1280×720 H.264, 23.2 s, no audio | VERIFIED |
| Committed HEAD autoplays and loops it on page load (`Home.jsx:76-82`), so every visit downloads it | VERIFIED (static) |
| The uncommitted redesign mounts it only when "Play showreel" opens the dialog (`Home.jsx:83-86`, `:128`) | VERIFIED (static) |
| `old-zeroto` replaced it with a 184 KB WebP collage (`b900795`) | VERIFIED (commit); HISTORICAL for live behaviour |
| The redesign README states before/after measurements (LCP 3.54 s → 1.83 s; JS 247.72 KB → 50.91 KB gzip) | HISTORICAL (local, earlier) |

## 6. Optimization opportunities (future phases only)

- The four campaign JPEGs (≈ 3.0 MB total) could be served as responsive AVIF/WebP derivatives; the 760² WebP thumbnails already exist for small sizes.
- The 13 MB raster-SVG logo files must not be shipped; a clean vector master is needed (Phase 03).
- Section backgrounds are 4800–7857 px wide; if any are kept, they need responsive derivatives.
- The video needs a poster, a compressed rendition, and on-demand loading (the redesign's approach).
- Service icons (~30 KB each for tiny glyphs) would benefit from SVG optimization.

## 7. Reusability summary

| Classification | Assets |
|---|---|
| READY TO REUSE | Vector logos (2), campaign thumbnails (5), redesign fonts (2) |
| REUSE AFTER OPTIMIZATION | Campaign originals (4), service icons (6), logo rasters (2), video |
| NEEDS ART DIRECTION REVIEW | Raster-SVG logo masters (4), AI sculpture (2) |
| NEEDS HIGHER QUALITY SOURCE | Raster-SVG small logo and wordmark (2) |
| NEEDS LICENSE VERIFICATION | Backgrounds (5), pricing art (4), stock photos (3), video |
| NOT VERIFIED | `project1.webp`, `magic eyes.webp`, plans PDF |
| MISSING | All 3D models, materials, environment maps, textures, audio, posters, 2.5D layers |

## 8. Future asset gaps

See the full production-readiness table in [V3-IMPLEMENTATION-RISKS.md](V3-IMPLEMENTATION-RISKS.md), section 3.
