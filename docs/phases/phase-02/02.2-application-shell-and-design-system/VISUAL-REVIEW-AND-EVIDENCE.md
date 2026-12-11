# Phase 02.2 — Visual Review and Evidence

**These screenshots document the foundation (shell, tokens, routes, controls), not the final art direction.** The cinematic V3 design, final typography and scene imagery belong to later phases. Nothing here is a final visual approval.

Capture: Playwright 1.66.0 Chromium (headless), production preview build (`vite preview`), DPR 1, Windows system fonts, network limited to the local server. Images are JPEG quality 78 (1.4 MB for 17 files). The specimen (image 10) was captured from the Vite dev server, because the specimen does not exist in production builds. Folder: [`evidence/`](evidence/).

## Screenshot inventory

| # | File | Viewport (CSS px) | Route / state | Requirement |
|---|---|---|---|---|
| 1 | `01-desktop-home-shell.jpg` | 1440×900 | `/` top: header, inline navigation (HOME current), hero | Desktop homepage shell |
| 2 | `02-mobile-home-shell.jpg` | 390×844 (mobile, touch) | `/` top: logo, "Menu +", hero | Mobile homepage shell |
| 3 | `03-desktop-navigation-current-and-focus.jpg` | 1440×900, clipped to 1440×260 | `/work/aghnam-aldera`, WORK focused (lime outline) and current (underline) | Desktop navigation (see note) |
| 4 | `04-mobile-navigation-open.jpg` | 390×844 | `/` with the fullscreen menu dialog open | Mobile navigation open |
| 5 | `05-work-archive-desktop.jpg` | 1440×900, full page 1440×1800 | `/work` | Work archive |
| 6 | `06-project-page-desktop.jpg` | 1440×900 | `/work/royal-tower` | Project page desktop |
| 7 | `07-project-page-mobile.jpg` | 390×844, full page 390×1270 | `/work/royal-tower` | Same project page mobile |
| 8 | `08-not-found.jpg` | 1440×900 | `/work/unknown` | Not-found route |
| 9a | `09-theme-work-section.jpg` | 1440×900 | `/` `#work` (editorial/light) | Light token combination |
| 9b | `09-theme-about-section.jpg` | 1440×900 | `/` `#about` (cobalt) | Accent token combination |
| 9c | `09-theme-services-section.jpg` | 1440×900 | `/` `#services` (editorial) | Light token combination |
| 10 | `10-design-system-specimen-full.jpg` | 1440 wide, full page 1440×3280 | `/__design-system` (dev only) | Palette, themes, primary/secondary/disabled/editorial controls, statuses, field, type roles |
| 11a | `11a-focus-skip-link.jpg` | 1440×900, clipped to 720×200 | `/work`, first Tab: skip link | Keyboard focus |
| 11b | `11b-focus-pill-button-contact.jpg` | 1440×900 | `/` contact, "Send message" focused | Keyboard focus on a primary control |
| 12a | `12-responsive-work-320x640.jpg` | 320×640 | `/work` | Responsive (compact mobile) |
| 12b | `12-responsive-work-768x1024.jpg` | 768×1024 | `/work` | Responsive (tablet) |
| 12c | `12-responsive-work-1920x1080.jpg` | 1920×1080 | `/work` | Responsive (large desktop) |

Dark (origin) combinations appear in images 1, 2, 4, 8, 11b; light (editorial) in 5, 6, 7, 9a, 9c, 12; cobalt in 9b; all three side by side in 10.

**Note on "desktop navigation open":** desktop has no menu to open. At ≥ 768 px the navigation is always visible inline, which is the approved minimal desktop header. Image 3 shows that state with the current-route and focus treatment. The fullscreen menu exists only below 768 px (image 4).

## What the screenshots show, and what they do not prove

They show layout and token rendering at the listed sizes in Chromium on Windows. The behaviours behind them (focus, dialog semantics, routing, overflow) are proven by the automated tests in AUTOMATED-REGRESSION-TESTING.md, not by these images. Other browsers and real devices were not captured.

## Review notes and corrections made during review

- The first specimen capture showed a large empty band under the palette: the `.page-pad` full-viewport minimum height also applied to the specimen. It now applies a specimen-scoped `min-height: 0`; image 10 was recaptured.
- Section headings were vertically centred against taller columns; they now align to the top (`align-content: start`).
- All public images were recaptured after the 200 % text-size fix and reviewed again: no visible change at normal text size.

## Visual limitations

- System fonts stand in for the candidate typefaces, so final typographic character is not represented.
- The hero uses a simple cobalt radial glow on Origin Black as a placeholder; it is not the V3 hero composition.
- Campaign artwork is the clients' original material; no art direction was applied.
- The sections still follow the retained single-page order; the cinematic chapter structure is not designed yet.
