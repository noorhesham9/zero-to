# Phase 02.5 — Hardware GPU and Responsive Verification

**TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.**

## 1. Hardware environment (observed)

| Item | Observed |
|---|---|
| Browser | installed Google Chrome 159.0.8154.58, headed, temporary profile (Playwright project `hardware-gpu-chrome`, enabled only with `ZT_HARDWARE_GPU=1`) |
| WebGL | `WebGL 2.0 (OpenGL ES 3.0 Chromium)` |
| Renderer (UNMASKED_RENDERER_WEBGL) | `ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 SUPER (0x00002187) Direct3D11 vs_5_0 ps_5_0, D3D11)` — a physical GPU, not SwiftShader |
| Viewport | 1280×720 CSS (canvas 1265×720, the page scrollbar takes the rest), DPR 1 |
| Quality signals | 12 logical cores, 16 GB device memory, `4g`, no Save-Data, no reduced motion, fine pointer, `softwareRenderer: false` |
| GPU flags | none added; no driver or browser setting changed |

Command: `ZT_HARDWARE_GPU=1 ZT_EVIDENCE_DIR=<scratch>/hardware npx playwright test --project=hardware-gpu-chrome` → **3 passed** (the Phase 02.4 renderer smoke, the Phase 02.4A composition smoke, and the new Phase 02.5 asset smoke `tests/e2e/hardware/hardware-assets.smoke.js`, 26.1 s).

## 2. Phase 02.5 hardware results (`evidence/hardware-assets.json`)

| Check | Result |
|---|---|
| Automatic start tier | **High** (not capped: the renderer is hardware) |
| GLB marker | High variant, 1,280 triangles, model kind, one instance |
| glTF with external `.bin` and albedo PNG | 12 triangles / 24 vertices / 1 texture; 3,353 B transferred of which 1,447 B dependencies |
| KTX2 | container KTX2, **transcoded to BC7 (BPTC)** on this GPU (SwiftShader transcodes to RGBA8), 7 mips, sRGB role matched; pixels sampled from the textured plane: top-left (249, 117, 68), bottom-left (26, 43, 142) — the pattern's distinct quadrants |
| HDR environment | RGBE + PMREM applied (generation 1); the metallic marker's sampled colour changed by **67.7** (mean channel difference, threshold 30) |
| Tier: drawing buffer | Ultra 1265×720 (pixel ratio 1) · High 1075×612 (0.85) · Balanced 822×468 (0.65) · Lite 632×360 (0.5) |
| Tier: frame time (150 real frames per tier, continuous scene) | p50 13.3 ms at every tier; p90 13.5 / 14.4 / 13.6 / 13.6 ms (Ultra/High/Balanced/Lite) — the diagnostic scene is far below the budget on this GPU, as expected; this is not a cinematic performance measurement |
| GSAP across a tier change | composition progress kept advancing (0.2628 → 0.2741), no reset |
| Composition alignment | sphere centre alpha 255 inside the mask, 0 outside |
| Hold to Decode across a tier change | still charging after the change, progress not reset (≥ 0.258), completed to `active`, returned to `idle` on release (temporary reveal kept) |
| Actual context loss | DOM fallback readable: background `#08090D`, headline `#F5F4F0` **18.08:1** (front and behind), label 16.91:1, buttons 18.08:1, slider 11.43:1 painted; 0 % white in the empty area |
| Restoration | asset GPU generation 1 → 2 (environment rebuilt); canvas / renderer / context ids unchanged (1 / 1 / 1) |
| Repeated tier changes | geometries 8 → 8, textures 2 → 2, programs 3 → 3, ledger 7 → 7, cache entries 2 → 2, leases 2 → 2 |

The two earlier hardware smoke tests also passed on the same run (renderer persistence, demand/continuous scheduling, tab switch, composition overlap, context-loss fallback): the Phase 02.5 changes did not regress them.

Screenshots: `evidence/26a-hardware-assets.jpg`, `26b-hardware-hdr.jpg`, `26c-hardware-composition-aligned.jpg`, `26d-hardware-context-loss.jpg`, `26e-hardware-restored.jpg`.

## 3. Responsive verification (emulation)

| Viewport | Project | Result |
|---|---|---|
| Pixel 7 emulation, 412×915 CSS, DPR 2.625, touch | `assets-mobile` (`tests/e2e/assets/mobile.spec.js`) | drawing-buffer pixel ratio per tier: Ultra 2 (device ratio capped), High 1.7, Balanced 0.975, Lite 0.5 — canvas width within ±1 px of CSS × ratio; renderer, canvas and context identity unchanged; no horizontal overflow (`evidence/mobile-pixel-ratio.json`) |
| same | integrated lab | composition centre alpha 255 at seek 0.5; Lite switches to the readable DOM composition with the behind-text visible; no overflow (`evidence/20b-mobile-integrated.jpg`) |
| 1280×720 desktop | `assets-desktop` | every desktop assertion in the asset and quality suites |
| Public routes 320–1920 px | existing `chromium-desktop` / `chromium-mobile` shell suites | unchanged, passing |

## 4. Limitations (NOT VERIFIED)

- One physical GPU (desktop NVIDIA, D3D11). No integrated GPU, no Apple GPU, no mobile GPU.
- Mobile results are emulation on a desktop SwiftShader renderer, not a phone.
- Safari and Firefox not tested.
- GPU memory in bytes not measured (only counts and estimates).
- Frame times are for diagnostic fixtures; final cinematic scenes need their own measurements.
