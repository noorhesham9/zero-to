# Phase 02.4 — Hybrid Composition Architecture

Owner amendment: [`2026-12-14-HYBRID-COMPOSITION-SCOPE-AMENDMENT.md`](../../../decisions/2026-12-14-HYBRID-COMPOSITION-SCOPE-AMENDMENT.md). **TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.**

## 1. Problem

Phase 02.3 has one shared canvas behind the semantic DOM: a 3D object could appear only behind content. The approved direction needs objects both behind and in front of selected typography, at the same time, with moving overlap.

## 2. Implemented mechanism (one canvas, one renderer, no render targets)

| Role (back → front) | Implementation | Interacts? | Accessibility |
|---|---|---|---|
| Background DOM layer | page/section backgrounds (unchanged) | — | — |
| **Background visual layer** | decorative typography (`.hc-back`, "ZERO", orange outline) created **inside `#scene-host`**, `z-index: 0`, positioned on the headline's midline | no (`pointer-events: none`) | `aria-hidden` (host and element) |
| **Shared WebGL layer** | the persistent canvas, now `position: relative; z-index: 1` inside the host (paints above the background visual layer) | no | `aria-hidden` |
| **Interleaved typography** | the **semantic** headline in the content layer. "IN FRONT" is painted normally (over the object). "BEHIND" carries a CSS `mask-image: radial-gradient(circle at var(--hc-x) var(--hc-y), transparent 0 var(--hc-r), #000 …)`: the hole is the object's projected silhouette, so the object appears **in front** of that segment | yes: text stays selectable, hit-testable, readable by assistive technology (masks are visual only) | real `h2` text |
| Foreground decorative DOM layer | `.hc-foreground` frame | no | `aria-hidden` |
| Interactive semantic DOM | composition controls (play, reverse, progress slider) | yes | native controls |
| Global navigation and dialogs | unchanged (sticky header z 20, native top layer) | yes | unchanged |

The section is a scoped scene window (`data-scene-presentation="window"`); nothing else on the site became transparent and opaque editorial sections still cover the canvas.

## 3. Why masks match the rendered object exactly

`compositionMath.ts` (pure) turns one progress value into one **pose**: a screen-space path (from the start of the "IN FRONT" segment to the end of the "BEHIND" segment, with an arc) is unprojected onto the z = 0 plane with the scene's own camera (fov 40°, distance 8), and the sphere radius is chosen so its **exact perspective silhouette** (half-angle asin(r/d)) has the desired screen radius. The same pose feeds:
- the WebGL consumer (sphere position and scale, then one `invalidate()`), and
- the DOM consumer (mask centre and radius relative to each masked segment, back-layer placement).

A sphere's silhouette is a circle (off-axis perspective stretching is small at these positions), so a circular CSS mask is exact within the soft 1 px edge. Non-spherical silhouettes (the future Living Zero) need a silhouette source such as an SDF/shape mask or a mask pass of the same renderer: **Phase 03 decision**.

## 4. Synchronization and layout

Recomputed on progress change, `resize`, `scroll` (passive) and `ResizeObserver` on the headline (text-size changes). Because the path is defined by the segments' own boxes, wrapped headlines (narrow screens) still get a path through both segments.

## 5. Modes and fallback

| Mode | When | Masks | Back layer |
|---|---|---|---|
| `hybrid` | renderer `ready` and the composition scene active | on | shown |
| `dom-only` | no renderer, WebGL failed, context lost, other scene | **off**: full headline painted | hidden |
| `reduced-motion` | `prefers-reduced-motion: reduce` | off | hidden; no movement required to read anything |

Motion timelines of the composition are owned by `lab:composition` and stop on route exit; the controller removes its listeners, CSS variables and the back-layer element on dispose.

## 6. Renderer preservation

No second canvas, renderer, context or render target. The composition scene is an ordinary registered scene (`diagnostic/composition`) on the shared renderer (verified: canvas/renderer/context identity unchanged across composition use and 30 replacements).

## 7. Rejected alternatives

| Alternative | Reason |
|---|---|
| Second canvas above the DOM | violates the single-renderer contract; two contexts |
| Text rendered in WebGL (SDF text) for the front layer | removes semantic text from the DOM; heavier; not needed for this capability |
| Render-target mask pass | more GPU memory and ownership for no gain with spherical silhouettes; reserved for complex silhouettes (Phase 03) |
| Decorative duplicate of the headline behind the canvas | duplicated text and alignment drift; masking the semantic text keeps one source of truth |
| `mix-blend-mode`/`clip-path` stacks | cannot express "object in front of one word and behind another" with a moving silhouette as simply |

## 8. Art-direction boundary

The sphere, words, outline and frame are technical fixtures. The Living Zero, final typography and campaign compositions are Phase 03 (artistic prototype) and Phase 04 (Hero integration).
