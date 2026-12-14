# Phase 02.3 — Camera and Render Scheduling

## 1. Camera ownership

Source: `experience/camera/cameraFoundation.ts`. The renderer owns exactly **one** `PerspectiveCamera`, given to React Three Fiber as its default camera and marked `manual` so R3F does not change its aspect; the camera foundation owns aspect and projection.

| Rule | Implementation |
|---|---|
| Default camera | fov 45°, near 0.1, far 100, position (0, 0, 6), looking at the origin (`DEFAULT_CAMERA`) |
| Scene requirements | `PreparedScene.camera` (fov, near, far, position, target) merged over the default by `resolveCamera()`; invalid values (fov ≤ 1 or ≥ 179, near ≤ 0, far ≤ near, non-finite vectors) fall back to the default |
| Ownership transfer | on activation `applyCamera(resolveCamera(scene.camera))`; on exit `resetCamera()`; the next scene starts from a clean default |
| No active scene | the default camera (safe state) |
| Viewport | `updateCameraAspect(width, height)` on every host resize; empty sizes ignored; projection matrix updated |

Coordinate conventions: three.js right-handed, +Y up, the default camera looks down −Z; one unit is an abstract scene unit (≈ 1 m). Diagnostic content stays within about ±3 units, so near/far 0.1/100 give ample precision. Diagnostic cameras: A (fov 45, z 7), B (fov 50, (0, 0.6, 6.5)), C (fov 45, z 6.5).

Not implemented (future Camera/Motion Engine): paths, fly-throughs, orbit, parallax, scroll- or GSAP-driven animation, final Hero framing.

Unit tests: default values; merge and validation; apply a scene camera (direction toward −Z) then reset to the default; aspect update with projection change, de-duplication and empty-size rejection.

## 2. Render-loop policy

There is exactly **one** frame loop: React Three Fiber's. The runtime only selects its mode:

| Condition | Mode |
|---|---|
| context lost, document hidden, or renderer disposed | `never` |
| active scene declares `frameMode: "continuous"` and reduced motion is not requested | `always` |
| otherwise (static scenes, no scene) | `demand` |

The mode is re-evaluated on scene activation and exit, visibility changes, reduced-motion changes, context loss and restoration. A static scene can therefore never leave the renderer in continuous mode, and leaving a continuous scene reverts to `demand`.

## 3. Demand rendering and invalidation

`invalidate()` (R3F's public `invalidate(state)`) is called when: a scene is activated or cleared, the store is bound, the viewport size changes, the camera changes (activation/reset), the loop mode changes away from `never`, and on explicit diagnostic request. Transient per-frame data never goes through React state: the frame counter is a plain number updated in the single `useFrame` subscriber, and scenes mutate three.js objects directly in `update()`.

## 4. Visibility

On `visibilitychange` to hidden the loop goes to `never`; on visible it returns to the scene's mode and invalidates once. Browsers also throttle or pause `requestAnimationFrame` in hidden tabs; the explicit `never` additionally stops continuous scenes from requesting frames.

## 5. Actual observations (headless Chromium 160, SwiftShader, 1280×720, DPR 1)

| Test | Observed |
|---|---|
| static scene A after activation | loop `demand`; **0 frames** in a 1,000 ms window |
| explicit `invalidate()` | ≥ 1 new frame, then 0 frames in 800 ms |
| scene change | frames rendered for the new scene (frame counter increased) |
| continuous scene B | loop `always`; **55 frames/s** |
| B → A | loop `demand`; 0 frames in 1,000 ms |
| B after five re-activations | **53 frames/s** (ratio 0.96: no duplicated loop) |
| reduced motion + scene B | loop `demand`; 0 frames in 1,000 ms (static pose) |
| synthetic hidden document | loop `never`; ≤ 1 frame in 800 ms; back to `always` on visible, rate ratio < 1.5 |
| resize sweep (320×640 … 1920×1080, 844×390) | drawing buffer = CSS size × DPR and camera aspect = w/h at every size; 0 horizontal overflow (`viewport-resizing.json`) |
| Pixel 7 emulation (DPR 2.625) | renderer pixel ratio **2** (capped), buffer 824 px wide for 412 CSS px |

Frame rates come from a software renderer and a trivial scene; they show that the loop is single and controllable, **not** production 60 FPS or real-device performance.

**Synthetic visibility:** headless Chromium cannot hide a page, so the test overrides `document.visibilityState` and dispatches `visibilitychange`. This verifies the handler, not real tab-switch behaviour (NOT VERIFIED on a real hidden tab). A manual check in the desktop app's hidden browser pane showed the browser itself throttling `requestAnimationFrame` to ≈ 3/s.

## 6. Not implemented

Motion Engine, GSAP integration, ScrollTrigger, normalized progress, adaptive frame-rate or quality control.
