# Phase 02.2 — Typography and Responsive Foundation

## 1. Candidate font families (from Phase 00; not selected)

| Role | Candidates | Status |
|---|---|---|
| Display | Space Grotesk or Archivo Black | candidate only — not installed |
| Body | Manrope or Inter | candidate only — not installed |
| Technical | IBM Plex Mono | candidate only — not installed |
| Artistic italic (selective) | Bodoni Moda | candidate only — not installed |

No font file, font package or font CDN was added. The final V3 typefaces, their licences and loading strategy are decided in Phase 03 with artistic approval.

## 2. Current fallback stacks (system fonts only)

| Token | Stack | Stands in for |
|---|---|---|
| `--font-sans` | `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | body candidates |
| `--font-display` | `"Arial Black", "Helvetica Neue", Helvetica, system-ui, -apple-system, "Segoe UI", sans-serif` (weight 800) | display candidates |
| `--font-mono` | `ui-monospace, "SFMono-Regular", "Cascadia Mono", Menlo, Consolas, "Liberation Mono", monospace` | IBM Plex Mono |

Rendering differs by operating system. The evidence screenshots were taken on Windows (Segoe UI, Arial Black, Cascadia Mono/Consolas).

## 3. Font-loading strategy

None needed now: there are no `@font-face` rules, no `@import`, no `url()` in tokens, and no external font request. A unit test asserts this, and the e2e network guard would record any external request. Phase 03 should self-host the selected subsets (WOFF2, limited weights, `font-display: swap`, size-adjusted fallbacks to limit layout shift).

## 4. Fluid type scale

| Role | Token | Value | Desktop target (spec) | Mobile minimum |
|---|---|---|---|---|
| Cinematic display | `--type-display` | `clamp(3.5rem, 12.5vw, 15rem)` | 120–240 px | 56 px |
| Hero headline | `--type-hero` | `clamp(3rem, 9.375vw, 11.25rem)` | 96–180 px | 48 px |
| Section heading | `--type-section` | `clamp(2.5rem, 6.25vw, 7.5rem)` | 64–120 px | 40 px |
| Project heading | `--type-project` | `clamp(2rem, 5vw, 6rem)` | 48–96 px | 32 px |
| Subheading | `--type-subheading` | `clamp(1.5rem, 1.1rem + 1.2vw, 2.5rem)` | — | 24 px |
| Body large | `--type-body-large` | `clamp(1.0625rem, 0.95rem + 0.45vw, 1.5rem)` | — | 17 px |
| Body | `--type-body` | `clamp(1rem, 0.9rem + 0.3vw, 1.25rem)` | 16–20 px | 16 px |
| Supporting | `--type-supporting` | `clamp(0.875rem, 0.84rem + 0.15vw, 1rem)` | — | 14 px |
| Interactive label | `--type-interactive` | `clamp(0.8125rem, 0.78rem + 0.12vw, 0.9375rem)` | — | 13 px |
| Caption | `--type-caption` | `clamp(0.75rem, 0.72rem + 0.1vw, 0.8125rem)` | — | 12 px |
| Technical label | `--type-technical` | `clamp(0.6875rem, 0.62rem + 0.1vw, 0.8125rem)` | 11–13 px | 11 px |

All sizes are in `rem`, so they follow the user's text-size setting. Display and hero sizes are reserved for the hero and future cinematic compositions; ordinary page headings use the section or project roles. Leading: 0.9 display, 1.02 headings, 1.55 body. Reading widths: 44ch and 65ch. Headings use `text-wrap: balance` and `overflow-wrap: anywhere`, so very large words cannot push the page sideways at high zoom.

No kinetic typography (splitting, masking, morphing) was implemented; text stays plain semantic text.

## 5. Breakpoints (approved ranges)

| Range | Classification | Implementation |
|---|---|---|
| 320–374 px | Compact mobile | `@media (max-width: 374px)`: hero actions stack vertically |
| 375–767 px | Mobile | `@media (max-width: 767px)`: menu button replaces inline navigation; single-column layouts |
| 768–1023 px | Tablet | `@media (max-width: 1023px)`: header height 64 px and layout adjustments |
| 1024–1439 px | Laptop | fluid tokens |
| ≥ 1440 px | Desktop | fluid tokens up to `--container-max` 1780 px |

Additional conditions: `(max-height: 540px)` for short landscape viewports (hero and page sections size to their content instead of a viewport minimum), and `(min-width: 840px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)` for the retained sticky campaign stacking. There are no duplicated mobile and desktop applications.

## 6. Viewport and safe areas

- `<meta name="viewport" content="width=device-width, initial-scale=1">` (unchanged). Pinch-zoom is not disabled.
- `--safe-*` tokens use `env(safe-area-inset-*)` and are applied to the header (top), the menu panel (top and bottom), the footer (bottom) and the skip link (top and left).
- **Limitation:** without `viewport-fit=cover` in the viewport meta, browsers report insets of 0, so these tokens are wired but have no effect yet. Turning on `viewport-fit=cover` also needs horizontal inset padding on the page gutters (landscape notches). That should be done and checked on real iOS devices, so it is deferred (REMAINING-RISKS-AND-DEFERRED-WORK.md).
- `--viewport-height` uses `100dvh` where supported (falls back to `100vh`). Sections are not forced to one viewport height, and `.page-pad` drops its minimum height on short screens.
- Native vertical scrolling only: no scroll hijacking, snapping or smooth-scroll library.

## 7. Actual responsive verification (Chromium emulation, not real devices)

| Viewport (W×H CSS px) | Routes checked | Overflow | Menu button | Method |
|---|---|---|---|---|
| 320×640 | `/`, `/work`, `/work/efreshha-w-farfeshha`, `/missing` | 0 | shown | e2e sweep |
| 375×812 | 〃 | 0 | shown | e2e sweep |
| 390×844 | 〃 | 0 | shown | e2e sweep |
| 768×1024 | 〃 | 0 | hidden | e2e sweep |
| 1024×768 | 〃 | 0 | hidden | e2e sweep |
| 1440×900 | 〃 | 0 | hidden | e2e sweep |
| 1920×1080 | 〃 | 0 | hidden | e2e sweep |
| 844×390 (landscape) | 〃 | 0 | hidden | e2e sweep |
| 667×375 (landscape) | 〃 | 0 | shown | e2e sweep |
| Pixel 7 profile (412×839, DPR 2.625, touch) | every e2e test | 0 on homepage sections | shown | full mobile project |
| 390×844 and 1280×800 at **200 % root text size** | `/`, `/work`, `/work/monstel`, `/missing` | 0 | — | e2e |

The 200 % text test found a real defect: 9 px of horizontal overflow on the hero headline at 390 px. Headings could not wrap a single long word. It was fixed with `overflow-wrap: anywhere` on headings and wrapping pill labels, and re-verified.

Visual checks: screenshots at 1440×900, 390×844, 320×640, 768×1024 and 1920×1080 (VISUAL-REVIEW-AND-EVIDENCE.md) were reviewed for clipped content. None was found, but there is no automated clipping detector, so "no clipped essential content" is recorded as PARTIAL.

## 8. Deferred to Phase 03

Final typeface selection and licensing; self-hosted font loading and fallback metrics; final type scale tuning against the chosen faces; kinetic and layered typography; art-directed layouts per scene; real-device typography review (iOS Safari, Android Chrome).
