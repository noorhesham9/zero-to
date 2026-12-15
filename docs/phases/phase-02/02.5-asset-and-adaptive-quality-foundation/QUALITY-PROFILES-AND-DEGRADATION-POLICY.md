# Phase 02.5 — Quality Profiles and Degradation Policy

## 1. Profiles (implemented: `profiles.ts`)

| Capability | Ultra | High | Balanced | Lite | Status |
|---|---|---|---|---|---|
| Render scale (× capped DPR) | 1.0 | 0.85 | 0.65 | 0.5, adaptive down to 0.35 | **implemented, browser-verified** (drawing buffer) |
| DPR cap | 2 | 2 | 1.5 | 1 | **implemented, verified** (desktop DPR 1 and Pixel 7 emulation DPR 2.625) |
| Frame budget defended | 18.2 ms (55 fps) | 18.2 ms | 33.3 ms (30 fps) | 33.3 ms | implemented; thresholds provisional |
| Asset variant (geometry / LOD, texture size) | ultra | high | balanced | lite (poster) | **implemented, verified** (marker 5,120 / 1,280 / 320 triangles / poster) |
| Environment reflections (HDR + PMREM) | on | on | off | off | **implemented, verified** |
| Hybrid Composition | masked | masked | masked | DOM (full readable headline) | **implemented, verified** |
| Particles | 1.0 | 0.6 | 0.25 | 0 | declared only: no scene has particles |
| Shadows | on | on | off | off | declared only |
| Post-processing | on | off | off | off | declared only |
| Semantic text, controls, business content | always | always | always | always | never reduced |

Measured drawing buffers (desktop 1280×720 viewport, DPR 1, headless): Ultra 1280×720, High 1088×612, Balanced 832×468, Lite 640×360 (`evidence/quality-tiers.json`). Pixel 7 emulation (412 CSS px wide, DPR 2.625): Ultra ratio 2, High 1.7, Balanced 0.975, Lite 0.5 (`evidence/mobile-pixel-ratio.json`).

The ratios are within the specification's starting ranges; the exact numbers are **provisional** and must be retuned on real cinematic scenes and real devices.

## 2. Starting tier

`high` by default (moderate), lowered only by explicit advisory signals: ≤ 4 cores or ≤ 4 GB device memory → `balanced`; effective type `2g` / `slow-2g` → `lite`. `ultra` is reached only through measured headroom. Device type alone never decides quality.

## 3. Caps applied in automatic mode

| Signal | Cap | Verified |
|---|---|---|
| Software renderer (SwiftShader, llvmpipe, "Microsoft Basic Render", …) | Balanced | yes: every headless run starts Balanced with reason "software renderer" |
| Save-Data | Lite, optional assets deferred | yes, **emulated** (init script) |
| Reduced motion | no tier cap; continuous rendering is off by the existing Phase 02.3/02.4 rules | yes |

A manual tier overrides the automatic caps (the user's explicit choice), except that Save-Data still defers optional downloads and the renderer's failure fallbacks always apply.

## 4. Degradation order

Specification order: internal resolution / DPR → particles → shadows / reflections → post-processing / shaders → geometry / LOD → Lite. The foundation applies what exists today, in that order between tiers: render scale and DPR cap → reflections → asset variant → Lite (DOM composition, poster variant, adaptive render scale). Particles, shadows and post-processing are declared so future scenes read one contract.

## 5. Deferred

- Final thresholds and per-scene overrides (Phase 03 scenes).
- Real-device calibration (mobile GPUs, Safari, Firefox).
- The public Experience Settings panel.
