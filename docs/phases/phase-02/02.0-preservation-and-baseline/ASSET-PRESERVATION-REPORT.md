# Phase 02.0 — Asset preservation report

## 1. Protected original assets: unchanged

All tracked media files in `client/public/` and `client/src/assets/` are unchanged. `git diff 518bc68` lists no tracked media path. This covers:

| Group | Files | Status |
|---|---|---|
| Vector logos | `client/public/Zero-To-logoWhite.svg`, `client/public/Zero-To-logo-wos.svg` | **Not modified** (verified by `git diff`) |
| Raster-in-SVG logos and logo rasters | `Zero-To-logo.svg`, `Zero-v.svg`, `src/assets/Zero-To logo.svg`, `Zero-To.svg`, `Zero-To2.svg`, `Zero-To (1).svg`, `Zero-To.png`, `Zero-To-_2_.webp` | Not modified |
| Campaign originals | `project1.jpeg`, `project2aghnam.jpeg`, `project3.jpeg`, `project4.jpeg`, `project1.webp` | Not modified |
| Showreel | `client/public/home_video.mp4` | Not modified (still used, on demand) |
| Section backgrounds, service icons, pricing art, plans PDF, stock photos, `magic eyes.webp` | as inventoried in Phase 01 | Not modified; unused by the baseline; DEFER (licence verification R16) |

No logo was edited, and no Living Zero or other new cinematic asset was produced.

## 2. Untracked assets: decisions

| Asset | Bytes | Decision | Location now |
|---|---|---|---|
| `campaigns/estate.webp` | 67,794 | KEEP (in use) | Repository, committed |
| `campaigns/aghnam.webp` | 88,658 | KEEP (in use) | Repository, committed |
| `campaigns/efreshha.webp` | 56,578 | KEEP (in use) | Repository, committed |
| `campaigns/monstel.webp` | 64,904 | KEEP (in use) | Repository, committed |
| `campaign-preview.webp` | 18,018 | DEFER (unreferenced derivative) | Repository, committed, not bundled |
| `zero-sculpture-1040.webp` | 59,220 | REMOVE (AI, conflicts with 00.6) | Backup only |
| `zero-sculpture-560.webp` | 21,224 | REMOVE | Backup only |
| `fonts/dm-sans-latin.woff2` | 36,932 | REMOVE (not V3 typography) | Backup only |
| `fonts/instrument-serif-italic.woff2` | 22,128 | REMOVE | Backup only |
| `licenses/DM-Sans-OFL.txt` | 4,482 | REMOVE (with the font) | Backup only |
| `licenses/Instrument-Serif-OFL.txt` | 4,405 | REMOVE (with the font) | Backup only |
| `client/docs/*.webp` (4) | 265,990 | KEEP as history | `docs/history/previous-redesign-2026-12-11/docs/` |
| `ZERO-TO-V3-PHASE-00-AGENT-PACK.zip` | 1,181,214 | REMOVE (duplicate) | Backup only |
| `ZERO-TO-V3-PHASE-00-AGENT-PACK/` (19 KPR screenshots, spec copy, historical review) | ~1.3 MB | KEEP LOCAL, ignored by Git | Workspace + backup |

Every removed asset met all six deletion conditions of the prompt (§12):

1. Its purpose was inspected.
2. Its references were checked: `grep` over `client/src` and `client/index.html` finds none after cleanup.
3. Its future V3 use was considered: none for the AI sculpture or the non-candidate fonts.
4. Its backup was verified by checksum and restoration test.
5. The build and runtime pass without it.
6. The decision is documented.

## 3. KPR references

- Not copied into `client/public` or `client/src`.
- Not imported, not bundled: the build output contains only `index.html`, one JS file, one CSS file and four campaign thumbnails.
- Not committed: ignored by `.gitignore`.
- Preserved in the backup: `untracked/ZERO-TO-V3-PHASE-00-AGENT-PACK/`.

## 4. Remaining asset risks (not resolved in this phase)

| Item | Risk | Owner phase |
|---|---|---|
| Licences for backgrounds, stock photos, pricing art, `home_video.mp4` | R16, undocumented | 03 / owner |
| Vector logo master and colours | Unconfirmed | 03 |
| Campaign source layers | Missing (Decode limited to final artwork) | 06 / owner |
| Team or studio photography | Missing | 08 / owner |
| Visual review of each image | Not performed in Phase 01 or 02.0 | 03 |
