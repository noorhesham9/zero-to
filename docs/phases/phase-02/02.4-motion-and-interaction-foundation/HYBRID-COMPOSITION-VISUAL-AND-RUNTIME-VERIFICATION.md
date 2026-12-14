# Phase 02.4 — Hybrid Composition: Visual and Runtime Verification

**TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.** Headless Chromium 160 (SwiftShader WebGL 2), diagnostics build, 1280×720 unless stated. Tests: `tests/e2e/motion/composition.spec.js` (16), `strict-mode.spec.js`. Raw numbers: `evidence/composition-interleaving-pixels.json`.

## 1. Selective interleaving, measured on real compositor output

Pixel classes of page screenshots (inner 60 % square of the sphere silhouette = 5,184 px):

| Situation | Text-white | Sphere-blue | Back-layer orange | Meaning |
|---|---|---|---|---|
| Sphere centred over **"IN FRONT"** (progress 0.205) | **1,754** | 3,397 | 0 | the semantic text is painted **over** the real sphere |
| Sphere centred over **"BEHIND"** (progress 0.71) | **0** | **5,169** | 0 | the sphere is **in front of** the semantic text |
| Same "BEHIND" segment, outside the silhouette | 3,193 of 7,178 | 0 | 140 | the word is still painted where the sphere is not |
| Back layer under the sphere, canvas hidden | — | 0 | **391** | the decorative layer is really there… |
| … canvas shown | — | 10,357 | **24** | …and the real sphere hides it (remaining pixels are square corners outside the circle) |

Both relations hold **at the same time**: one headline has a word in front of the object and a word behind it, plus a decorative layer behind the object.

Framebuffer check (independent of the DOM): at the mask centre the renderer's pixel is opaque (alpha 255) and 6 px outside the mask radius it is transparent (alpha 0), so the CSS mask circle coincides with the rendered silhouette.

## 2. Moving overlap synchronized by one progress

| Check | Result |
|---|---|
| Seek 0.1 / 0.3 / 0.5 / 0.7 / 0.9 / 0.6 / 0.2 | at every position: framebuffer opaque at the mask centre, transparent just outside; CSS mask radius = pose radius (< 1.5 px) |
| Forward playback, paused at three points; reverse, paused | same checks pass at each pause (more than 6 distinct progress values sampled) |
| 20 forward/reverse reversals | 0 active timelines afterwards; listeners on the composition progress and pose unchanged |
| Recording | `hybrid-composition-moving-overlap.webm` (outside Git): moving sphere passing behind "IN FRONT", in front of "BEHIND" and of the "ZERO" outline, forward, reverse, forward, then context loss → readable DOM composition, then restoration |

## 3. Responsive behaviour

Masks aligned with the rendered sphere (centre opaque, edge transparent at 3 progress positions) and **no horizontal overflow** at 320×640, 375×812, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080, 844×390 (landscape) and 1280×720 with **200 % root text size**; the headline never overflows its box. On narrow screens the headline wraps to two lines and the path runs diagonally from "IN FRONT" to "BEHIND" (screenshot `14-composition-mobile-390.jpg`). Artistic arrangement per viewport is not tuned (Phase 03).

## 4. Pointer and accessibility safety

- `elementFromPoint` at the sphere centre over "BEHIND" returns the semantic `BEHIND` span: masked text stays interactive and selectable.
- The heading's accessible name is "IN FRONT BEHIND" (one semantic heading; no duplicate text).
- The back layer lives in the `aria-hidden` scene host; the foreground frame is `aria-hidden`; both have `pointer-events: none` and contain no focusable element.
- Composition controls (Play forward, Reverse, slider) are clickable; global navigation stays above; native scrolling works.

## 5. Fallback, context loss, reduced motion

| Case | Result |
|---|---|
| WebGL unavailable (injected null context) | mode `dom-only`, computed `mask-image: none`, back layer hidden, the whole "BEHIND" word painted (screenshot 15) |
| Real context loss | mode `dom-only` immediately; after restoration back to `hybrid` at the same progress (0.75) |
| Reduced motion | mode `reduced-motion`: no masks, no back layer, stable readable headline |
| StrictMode (dev) | exactly one back layer and one `lab:composition` scope |

## 6. Limitations

- Circular masks are exact for spheres; complex silhouettes need a different mask source (Phase 03).
- Verified in Chromium only (CSS masks have prefixed/unprefixed differences in other engines; not tested in Safari/Firefox).
- The headline's mask follows the object only inside the composition section; global page-wide interleaving was not built.
- Not final art direction: geometry, colours, words and layout are diagnostic.
