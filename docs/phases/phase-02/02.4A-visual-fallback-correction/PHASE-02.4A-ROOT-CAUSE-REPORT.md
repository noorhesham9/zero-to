# Phase 02.4A — Root-Cause Report: White Context-Loss Fallback

**Status:** investigated and verified, 2026-12-14. **Scope:** Phase 02.4A corrective phase only.

## 1. The defect

During independent review of the Phase 02.4 evidence, the owner's architect compared two screenshots:

| Evidence | Background | Headline | Contrast |
|---|---|---|---|
| `02.4-…/evidence/15-composition-dom-only-fallback.jpg` (injected init failure) | `#08090D` | `#F5F4F0` | ≈ 18:1 |
| `02.4-…/evidence/16-context-loss-composition-dom-only.jpg` (actual context loss) | `#FFFFFF` | `#F5F4F0` | ≈ 1.1:1 |

In the context-loss screenshot, everything between the opaque header and footer was white: the headline, buttons, labels and slider were nearly invisible. The Phase 02.4 tests checked only that the mask was removed and that the DOM existed, so they passed while the screen was unreadable. That gap in the tests is part of the defect.

Both screenshots stay unchanged in the Phase 02.4 evidence folder as historical evidence.

## 2. What was ruled out, and how

Every candidate cause was measured in a real browser (headless Chromium 160 with SwiftShader, diagnostics build). Pixels were read from page screenshots, which are the compositor output. Probe scripts are preserved in `client/reports/evidence-02.4A/` (git-ignored) and in the final external checkpoint.

| Candidate cause | Check | Result |
|---|---|---|
| Missing fallback background tokens or theme inheritance | Computed backgrounds of the section and its ancestors, before and during loss | Unchanged. Section, lab and `main` were transparent; `.app` and `body` were `rgb(8, 9, 13)`. No CSS value changed. **Not the cause.** |
| A transparent scene window | The section is a `data-scene-presentation="window"`, transparent by design | **Required for the defect to be visible, but not its source.** It lets whatever is behind it show. |
| Incorrect layer visibility (decorative back layer) | Removed `.hc-back` before the loss | Stayed dark. But an empty `div` in the same place did not turn the canvas white either. The back layer only *triggers* the defect (see below). |
| Canvas `z-index` or `position` from Phase 02.4 | Reset to `static` / `auto` | Still white. **Not the cause.** |
| **The lost WebGL drawing surface** | Hid the canvas (`visibility: hidden`) while the context was lost | **Dark again; white again when shown.** The canvas is the white surface. |

## 3. Root cause

**Chromium composites a WebGL canvas whose context is lost as opaque white as soon as that canvas is repainted.** Until something invalidates its paint, the browser keeps showing the last (transparent) frame.

This was reproduced in a plain page with no application code: one WebGL 2 canvas created with `alpha: true`, cleared to transparent and placed over a dark page (`probe7.mjs`):

| Browser | WebGL renderer | Before loss | Lost, not repainted | Lost, after any repaint | Lost, canvas hidden |
|---|---|---|---|---|---|
| Headless Chromium 160.0.8195.19 | ANGLE / SwiftShader | `8,9,13` | `8,9,13` | **`255,255,255`** | `8,9,13` |
| Installed Chrome 159.0.8154.58 | ANGLE / NVIDIA GTX 1650 SUPER, Direct3D 11 | `8,9,13` | `8,9,13` | **`255,255,255`** | `8,9,13` |

The application's own defect was that **the shell kept a lost canvas visible**:
- In Phase 02.3/02.4 the shared canvas stayed in the layout throughout `context-lost`, which includes the whole time restoration is pending (up to the 5-second timeout).
- Anything that repainted it during that window turned it into a full-viewport white layer behind every transparent scene window.

What repaints it (each confirmed with a probe, `probe6.mjs`):
- a style or layout change inside `#scene-host` — in the Composition lab, hiding the decorative back layer when the lab switched to DOM-only;
- adding a sibling element to the scene host;
- `outline` or `transform` changes on the canvas;
- resizing the viewport.

**Why Phase 02.3 did not show it.** The render lab's context-loss screenshot (`02.3-…/evidence/10-context-lost-dom-usable.jpg`) stayed dark only because nothing repainted the canvas during that test. With a forced repaint, the same render lab also turned white (`probe6.mjs`). The defect was therefore latent in the Phase 02.3 shared-canvas architecture. The Phase 02.4 Composition lab was the first view to trigger it.

## 4. Affected renderer states

| State | Canvas in DOM | Affected before 02.4A |
|---|---|---|
| `context-lost` (restoration pending) | yes | **Yes** — white on any repaint |
| `failed` after restore timeout / loss limit | removed | No (no canvas) |
| `failed` at initialization / chunk failure | removed / never created | No |
| `unsupported`, `dormant`, `loading` | none | No canvas. But scene windows were always transparent, so a light-themed window would have lost its own background (see the correction report). |
| `initializing` | yes, no frame drawn yet | Not observed white; covered by the correction anyway |
| `ready` | yes | No |

## 5. Correction summary

See [VISUAL-FALLBACK-CORRECTION.md](VISUAL-FALLBACK-CORRECTION.md):
- the shared canvas is shown only while the renderer is live (`ready`);
- scene windows are transparent only while the scene is live; in every fallback state they paint their own theme background.
