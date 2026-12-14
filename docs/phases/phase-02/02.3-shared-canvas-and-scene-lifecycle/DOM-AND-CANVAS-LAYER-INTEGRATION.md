# Phase 02.3 — DOM and Canvas Layer Integration

## 1. Actual stacking (back to front)

| # | Layer | Element | z | Pointer events | Notes |
|---|---|---|---|---|---|
| 0 | page background | `.app[data-theme=origin]` background | — | — | Origin Black |
| 1 | **shared canvas** | `#scene-host > canvas.scene-canvas` | `--z-scene` 0, fixed, full viewport | none (host and canvas) | transparent clear (`alpha: true`); `aria-hidden` host; `tabIndex -1` |
| 2 | semantic content | `main#main`, footer | `--z-content` 1 | normal | the scene is visible only where content is transparent |
| 3 | navigation | `header.site-header` (sticky) | `--z-navigation` 20 | normal | above the scene |
| 4 | dialogs | native `<dialog>.showModal()` | top layer | modal, background inert | above everything |
| 5 | announcer, skip link | unchanged from 02.2 | 40 / 50 | — | |

The Phase 02.2 z-order contract is unchanged; the canvas fills the existing scene host.

## 2. Transparent and opaque scene presentation

Nothing was made transparent globally; public pages look exactly as in Phase 02.2 (their themed sections are opaque, and no public route requests a scene). Two scoped rules (`styles/shell.css`):

- `data-scene-presentation="window"`: the section drops its background (also when it has a `data-theme`), so the scene shows through. Text placed over the scene needs its own contrast treatment (the lab uses a dark translucent panel, `rgb(8 9 13 / 0.72)`).
- `data-scene-presentation="opaque"`: the section's theme background covers the scene.

## 3. Visual verification (diagnostics build, headless Chromium, screenshots of real compositor output)

| Check | Method | Result |
|---|---|---|
| geometry actually visible | 1×1 screenshot pixel at (62 % width, 50 % height), between the two lab panels | orange (the cube) |
| DOM text over the scene | `elementFromPoint` on the h1 resolves to the h1; screenshot 01 shows text over the cube | pass |
| opaque editorial section covers the scene | scrolled into view: screen pixel = (245, 244, 240) Editorial White, while the framebuffer at the centre is still orange | pass (screenshot 03) |
| navigation above the scene | `elementFromPoint` at the WORK link resolves to the link; computed z: host 0 < main 1 < header 20 | pass |
| modal above the scene | dialog `:modal`; its centre resolves inside the dialog; the backdrop corner resolves to the dialog (page inert); Escape closes; focus returns to the opener | pass (screenshot 06) |
| focus visible over the scene | keyboard focus on a lab link: outline style ≠ none, width ≥ 2 px | pass (screenshot 07) |
| mobile | Pixel 7: scene renders, menu dialog above it, navigation keeps the renderer | pass (screenshots 05, 05b) |
| no horizontal overflow | lab and 7 resize viewports: 0 | pass |

## 4. Pointer-event rules

The canvas never receives input: `pointer-events: none` on host and canvas, no R3F event system connected, `elementFromPoint` over the scene never returns the canvas. Native scrolling works over the scene (mouse wheel test). Future scene interaction (e.g. the hold interactions) must use explicit DOM controls in the content layer, never a globally interactive canvas.

## 5. Dialog behaviour and focus safety

Dialogs render in the browser's top layer, so z-index cannot put the canvas above them. The canvas is not focusable (`tabIndex -1`) and is hidden from assistive technology (`aria-hidden` host); the DOM remains the only accessible content.

## 6. Foreground / background composition: limitation

With one canvas behind the DOM, rendered objects can only appear **behind** DOM layers (through transparent "window" regions). Placing selected 3D elements visually **in front of** DOM content needs one of: rendering that DOM content inside WebGL (e.g. SDF text), scissored views into a canvas placed above the content with `pointer-events: none` and an alpha mask, or CSS masking. Each has accessibility, performance or complexity costs and must be designed with the art direction. **Deferred** to the cinematic phases (03/05). No second permanent canvas and no compositor were added.
