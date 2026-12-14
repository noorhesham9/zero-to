# Phase 02.4A — Contrast and Context-Loss Verification

All values below were **measured on the compositor output** (page screenshots or CDP screencast frames), not inferred from CSS. The JSON for every row is in [`evidence/`](evidence/).

TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

## 1. Method (`client/tests/e2e/motion/contrastHelpers.js`)

- **Effective background:** the most frequent colour of a screenshot of the element's box.
- **Computed ratio:** the element's computed `color` against that background (WCAG relative-luminance formula).
- **Painted ratio:** the on-screen colour with the highest contrast against the background, among colours covering at least 0.5% of the region. This proves the text is actually painted in a contrasting colour, not just declared.
- **Empty-area white share:** the fraction of near-white pixels (all channels above 235) in an empty part of the composition section. The defect measured **1.0** here.
- **Focus ring:** the `outline-color` against the surrounding background, plus the number of ring-coloured pixels actually on screen.
- **White intermediate frames:** every frame the compositor produced during loss and restoration, taken from the Chrome DevTools Protocol `Page.startScreencast`. The largest white share in the empty area is reported.

Targets: ordinary text 4.5:1; large text (the headline) 3:1; non-text controls and focus indicators 3:1. These are targeted checks of this composition, **not a claim of WCAG conformance**.

## 2. Before and after (actual context loss, Composition lab, 1280×720)

| Measure | Phase 02.4 (defect) | Phase 02.4A (corrected) |
|---|---|---|
| Background behind the section | `#FFFFFF` (the lost canvas) | `#08090D` (origin theme) |
| Empty-area white share | **1.0** (test failure on the 02.4 code) | **0** |
| Headline `#F5F4F0` | ≈ 1.1:1 | **18.08:1** (painted 18.08) |
| Label `#C9FF38` | ≈ 1.2:1 | **16.91:1** |
| Button text, "Progress" label | ≈ 1.1:1 | **18.08:1** |
| Slider (painted track/thumb) | below 3:1 (light blue on white, estimated from evidence 16) | **11.43:1** |
| Focus ring `#C9FF38` | ≈ 1.2:1 | **16.91:1**, 558 ring pixels |
| White frames during loss (incl. forced resize repaint) | full white | **0** across 4 frames |
| White frames during restoration | — | **0** across 2 frames |

The "defect" column for contrast comes from the architect's pixel inspection and the contrast formula. The white share of 1.0 was measured by the new tests running against the restored Phase 02.4 source (see the regression report §2).

## 3. Every renderer state (headless Chromium 160, SwiftShader; diagnostics build)

| State | How it was produced | Background | Headline | Label | Buttons | Slider (painted) | Focus ring | Empty-area white |
|---|---|---|---|---|---|---|---|---|
| Normal hybrid (`ready`) | real scene | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | 16.91 | 0 |
| Renderer loading | runtime chunk held back by a route | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | — | 0 |
| Actual context loss (restoration pending) | `WEBGL_lose_context.loseContext()` + forced resize repaint | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | 16.91 | 0 |
| Context restoration | `restoreContext()`; sphere drawn again | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | — | 0 |
| Restoration timeout → permanent DOM-only | no restore within 5 s | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | 16.91 | 0 |
| WebGL initialization failure | `getContext("webgl2")` returns `null` | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | 16.91 | 0 |
| Renderer chunk failure | runtime chunk request aborted | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | — | 0 |
| WebGL 2 unavailable | `WebGL2RenderingContext` removed | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | — | 0 |
| Reduced motion (live, then lost) | `prefers-reduced-motion: reduce` | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | — | 0 |
| Navigation while lost | Composition → Hold → Composition, then restore | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | — | 0 (Hold heading 18.11) |
| Mobile (Pixel 7 emulation, 390×844) | loss + viewport repaint, then restore | `#08090D` | 18.08 | 16.91 | 18.08 | 11.43 | — | 0 |
| Light editorial window in fallback | `data-theme="editorial"` window inserted for the test | `#F5F4F0` | text `#08090D` 18.08 | — | — | — | — | (light by design) |

Notes:
- "Renderer initializing" lasts one synchronous effect, so it cannot be held open in a browser test. It is covered by the unit test (`sceneVisualOf("initializing") === "fallback"`) and the CSS rule.
- The light editorial window is transparent while the scene is live (`rgba(0, 0, 0, 0)`). In fallback it shows its editorial white background, which proves the correction does not force black.

## 4. Hardware GPU (installed Chrome 159.0.8154.58, NVIDIA GeForce GTX 1650 SUPER, ANGLE Direct3D 11)

Results from `hardware-composition-smoke.json`:

| Check | Result |
|---|---|
| Backend | `ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 SUPER (0x00002187) Direct3D11 vs_5_0 ps_5_0, D3D11)`, WebGL 2.0. Not software. |
| GSAP forward | sphere x 51.5 → 534.7 px at progress 0.511 after 1.2 s; 91 renderer frames; then 0 idle frames in 1 s |
| GSAP reverse | progress 0.495 after 1.2 s, then 0; no active timelines left |
| Overlap over "IN FRONT" | 3,397 sphere-blue and 1,754 text-white pixels of 5,184: text painted over the sphere |
| Overlap over "BEHIND" | 5,168 sphere-blue and 0 text-white pixels of 5,184: sphere in front of the text |
| Actual context loss | 5 screencast frames, white share 0; headline 18.08, label 16.91, buttons 18.08, slider 11.43, focus ring 16.91 (564 px) |
| Restoration | 3 frames, white share 0; sphere drawn (1,296 of 1,296 pixels blue); readable 18.08 |
| One renderer and context | canvasId 1, rendererId 1, contextId 1; rendererCreations 1; canvasElementsCreated 1; 1 loss and 1 restore event; 1 canvas |

## 5. What these checks do not cover

- WCAG conformance as a whole (only the measured elements and states).
- Text over a *live* scene: art direction must provide contrast there (Phase 03/04).
- Safari, Firefox, real mobile devices, other GPUs and screen readers.
- The single compositor frame that could fall between a GPU loss and the `webglcontextlost` event (correction report §5). Screencasts observed none.
