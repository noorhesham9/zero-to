# Phase 02.0 — Preserved improvements

These are the improvements from the previous redesign that are retained in the baseline, and the ones deferred to a later phase.

None of them is the V3 implementation:

- The retained still/lazy patterns are not the Adaptive Quality Engine.
- The menu is not the Navigation Dimension.
- The form is not the final V3 contact form.

## 1. Retained in the active baseline (verified in code and at runtime)

| Improvement | Location | Evidence | Future owner phase |
|---|---|---|---|
| Semantic landmarks (`header`, `main#main`, `section` + `aria-labelledby`, `footer`, `nav aria-label`) | `App.jsx`, all sections | Runtime: 5 sections `home, work, studio, services, contact`; headings h1–h3 in order | 02.2 shell |
| Skip link to main content | `App.jsx:12`, `index.css` `.skip-link` | Present; becomes visible on focus | 02.2 |
| `:focus-visible` outline | `index.css` | Present | 02.2 design system |
| Accessible menu: `aria-expanded`, `aria-controls`, Escape closes and returns focus to the toggle, outside `pointerdown` closes | `Header.jsx:9-41` | Runtime (375 px): open → `aria-expanded="true"`, nav `display:grid`; Escape → `false`, focus on toggle | 10 Navigation |
| Keyboard-operable service disclosures with no hold required | `Services.jsx` (`<details name="service">`) | Runtime: 6 disclosures; first opens on click | 07 (accessible alternative to Transform) |
| Reduced-motion respect for sticky card stacking | `index.css` (`@media … (prefers-reduced-motion: no-preference)`) | Static | 02.5 / 13 |
| Lazy campaign images: IntersectionObserver with 300 px margin, `loading="lazy"`, `decoding="async"`, intrinsic size; falls back when IO is missing | `LatestProjects.jsx:5-20,31` | Runtime: images resolve after scrolling; all 4 decoded | 02.5 Asset Manager |
| Optimized 760² campaign thumbnails | `src/assets/campaigns/*.webp` (277,934 bytes in total) | Build output: 56.58–88.66 kB each | 06 |
| On-demand video: showreel `<video>` created only when the dialog opens and unmounted on close; native `<dialog>` with Escape/backdrop close | `Home.jsx` | Runtime: open → video mounted; close → unmounted (after React state update) | 04 |
| No external font requests; native browser features instead of dependencies (fetch, FormData, dialog, details) | `index.html`, components | Runtime resource list: only JS, CSS, logo, 4 thumbnails | 02.1 |
| Contact submission guard (`busy` ref), button disabled while sending | `ContactUs.jsx:6,11,53` | Static | 09 |
| Success only on `response.ok && data.status === "success"`; fields reset only after confirmed success | `ContactUs.jsx:24-29` | Static (no request sent, per prompt) | 09 |
| Input preserved after failure; network vs server error messages | `ContactUs.jsx:30-34` | Static | 09 |
| Accessible labels for every input; `role="status"` live feedback | `ContactUs.jsx:48-54` | Runtime: 4 labelled fields | 09 |
| Environment-based endpoint (`VITE_CONTACT_ENDPOINT`, default: the existing production URL) | `ContactUs.jsx:3` | Static | 09 |
| Real social links only; no `#` placeholders | `Footer.jsx` | Runtime link list | 09 footer |

## 2. Deferred: preserved in the backup, not active

| Improvement | Why not retained now | Exact source | Behaviour | Future phase |
|---|---|---|---|---|
| Adaptive still-mode / capability gating | Coupled to the removed CSS scroll scene and AI sculpture (`useScrollScene`) | Backup `modified-working-copy/client/src/components/home/Home.jsx` lines 6-77, condition at line 43; CSS `modified-working-copy/client/src/index.css` lines 101-103, 216-228 | Still mode if `prefers-reduced-motion: reduce` **or** `max-height: 540px` **or** `navigator.connection.saveData` **or** `navigator.deviceMemory <= 2` **or** `navigator.hardwareConcurrency <= 2`, or when IntersectionObserver is missing. Re-evaluated on media-query and connection `change` events. Scroll listeners attached only while the scene is in view; rAF-throttled; full cleanup on unmount. | **02.5** Quality Engine seed (tiers must still use measured frame time) |
| rAF-throttled, in-view-only scroll progress (`--progress` CSS variable) | Part of the CSS-only cinematic concept, which must not replace the V3 engine | Same file, lines 25-41 | Normalized 0–1 progress from scroll position; measured on resize | Pattern reference for **02.4** / 05 (the V3 engine uses GSAP/ScrollTrigger) |
| Responsive image `<picture>` with a mobile source | Only used for the removed sculpture | Same file, lines 105-108; `index.html` preload with `media` | Different source ≤ 640 px plus a media-scoped preload | 02.5 / 13 |
| Redesign measurements (LCP 3.54 s → 1.83 s; JS 247.72 → 50.91 KB gzip, …) | Documentation | `docs/history/previous-redesign-2026-12-11/README-ar.md` | HISTORICAL; not re-measured | 13 |

## 3. Explicitly not carried forward (conflicting)

- AI-generated hero sculpture
- the headline "From zero to impact."
- the rewritten philosophy
- the rewritten service and campaign descriptions and sector labels
- DM Sans / Instrument Serif typography
- the CSS-only cinematic scroll scene
- the "Studio identity / Campaign in focus" scene rail

All are recoverable from the backup.
