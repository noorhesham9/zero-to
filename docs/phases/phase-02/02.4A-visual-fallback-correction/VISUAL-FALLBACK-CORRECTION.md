# Phase 02.4A — Visual Fallback Correction

## 1. Design

There is one new, reusable concept: the **scene visual state**. It is derived from the existing renderer state machine. No second state machine or recovery path was added.

| `rendererController` status | Scene visual | Canvas | Scene windows (`data-scene-presentation="window"`) |
|---|---|---|---|
| `ready` | **live** | shown | transparent: the scene shows through |
| `dormant`, `unsupported`, `loading`, `initializing`, `context-lost` (incl. restoration pending), `failed` (init, chunk, restore timeout, loss limit), `shutdown` | **fallback** | hidden (`visibility: hidden`) or absent | paint their **own theme background** (`var(--color-bg)`) |

Why the canvas must be hidden, not just tolerated: Chromium composites a lost WebGL canvas as opaque white once it is repainted (root-cause report §3). Hiding it means the lost surface is never composited, whatever repaints happen while restoration is pending.

Why windows paint their theme background in fallback:
- A transparent window only makes sense when a scene is behind it.
- Without one, the window shows its own theme, so its text keeps the contrast that theme was designed for. This holds for the dark origin and cobalt themes and for the light editorial theme.
- Nothing is forced to black: an editorial (light) window stays `#F5F4F0` with dark text.
- Opaque sections are unchanged.

## 2. Implementation (3 source files, no new dependency)

| File | Change |
|---|---|
| `client/src/experience/rendering/rendererState.ts` | `SceneVisual` type and pure `sceneVisualOf(state)`: `"live"` only for `ready`. In the initial bundle, as is the state machine. |
| `client/src/app/shell/SceneHost.tsx` | `#scene-host` gets `data-scene-visual={sceneVisualOf(renderer)}`, next to the existing `data-renderer-status`. |
| `client/src/styles/shell.css` | Scene-presentation rules (below). |

```css
.app [data-scene-presentation="window"],
.app [data-scene-presentation="opaque"] { background-color: var(--color-bg); }
.layer--scene[data-scene-visual="live"] ~ .layer--content [data-scene-presentation="window"] { background-color: transparent; }
.layer--scene:not([data-scene-visual="live"]) .scene-canvas { visibility: hidden; }
```

- `#scene-host` is the first child of `.app` and `main.layer--content` a later sibling, so a general-sibling selector scopes the rule. No `:has()` and no global transparency are needed.
- Rules apply only to elements that opted in with `data-scene-presentation`. No production route uses a scene window today, so the public site's appearance is unchanged; the production renderer stays dormant.
- `visibility: hidden` keeps the canvas in layout. Its size, the ResizeObserver, camera aspect and renderer identity are unaffected.
- Restoration makes the status `ready` before the canvas is shown again. At that point the context is valid and its new drawing buffer is transparent until three.js draws the next frame.

## 3. Behaviour by state (verified, see the contrast report)

| State | What the user sees |
|---|---|
| Renderer dormant (public site) | Unchanged; no renderer is downloaded. |
| Renderer loading | Section on its theme background, no canvas; then the scene appears when live. |
| Renderer ready | Hybrid composition unchanged (masks, decorative back layer, real sphere). |
| WebGL unavailable / init failure / chunk failure | DOM-only composition on the theme background. |
| Actual context loss, restoration pending | Canvas hidden; masks and back layer removed (existing 02.4 behaviour); full headline and controls readable. |
| Context restoration | Canvas shown again; the composition returns to hybrid; the same canvas and renderer. |
| Restoration timeout | Permanent DOM-only fallback; canvas removed (existing 02.3 behaviour). |
| Reduced motion | Stable unmasked composition (existing 02.4 behaviour); readable also during loss. |
| Navigation during failure | Every lab view readable; the current scene restores on the same renderer. |

## 4. What was not changed

- The shared renderer, Scene Director, cancellation, resource ownership, MotionScope, unified scheduling, normalized progress, ScrollTrigger, all three hold policies and the Hybrid Composition controller are untouched.
- No silhouette system was added for The Living Zero; that remains Phase 03.

## 5. Limitations

- **Gap between loss and event.** Between the GPU losing the context and the browser dispatching `webglcontextlost`, the status is still `ready` and the canvas is still shown. A repaint inside that gap could show one white frame. The browser notifies only through that event, so the application cannot act earlier. Frame-by-frame screencasts of real losses showed no white frame (contrast report §3).
- **Browser coverage.** Verified in Chromium 160 (SwiftShader) and Chrome 159 on one NVIDIA GPU. Safari's and Firefox's lost-canvas paint behaviour was not tested; the correction hides the canvas regardless of how a browser paints it.
- **Art direction over a live scene.** Text over a *live* scene still needs its own contrast treatment (Phase 02.3 contract). This correction guarantees contrast in fallback states only.
