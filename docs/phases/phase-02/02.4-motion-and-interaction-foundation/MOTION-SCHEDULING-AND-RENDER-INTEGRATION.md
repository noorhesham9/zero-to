# Phase 02.4 — Motion Scheduling and Render Integration

## 1. Strategy (implemented)

**GSAP's ticker is the single motion clock; React Three Fiber's demand loop is the single render loop; progress values connect them.**

1. Every timeline is a GSAP timeline on GSAP's global ticker (`gsap.ticker`, requestAnimationFrame-based, with lag smoothing and auto-sleep). In GSAP 3.15.1 the root-timeline update is the ticker's first listener, so other listeners see already-updated values (verified in `gsap-core.js`).
2. Timelines write only authoritative `ProgressValue`s. Consumers apply them (DOM style, CSS variables, three.js objects).
3. A consumer that changes what WebGL draws requests **one** renderer frame per change (`invalidate()`: R3F's for scene components, `MotionScheduler.requestRender()` through the render bridge elsewhere). Nothing else wakes the renderer.
4. Non-GSAP clocks (hold charging/restoring) use `MotionScheduler.subscribeFrame`, which multiplexes **all** subscribers on **one** ticker listener that is attached only while there is at least one subscriber; with none, GSAP's ticker can auto-sleep (GSAP sleeps only when it has fewer than two listeners).

There is no other requestAnimationFrame loop: no per-scene loop, no per-component loop.

## 2. Consequences, measured

| Behaviour | Observed (headless Chromium 160, SwiftShader) |
|---|---|
| DOM motion with **no canvas** (`/__motion-lab/dom`) | completes; renderer `dormant`; `renderRequests` 0 |
| DOM motion with WebGL unavailable (injected null context) | completes; renderer `failed` |
| 3D motion on the demand renderer | > 20 renderer frames during the 1.2 s timeline; loop stays `demand` |
| After completion | **0 renderer frames in 1 s**; `activeTimelines` 0; scheduler `frameSubscribers` 0 |
| Repeated activation (30 start/cancel cycles, 30 scene replacements) | frame subscribers 0, active timelines 0, owned timelines back to the reference |
| Context loss during motion | DOM motion completes; render requests refused (`renderRequestsRefused`); after restoration the scene shows the current progress (lime cube at progress 1) |
| Hidden document | GSAP's ticker is rAF-based, so the browser stops it; renderer goes to `never` (verified with a real tab switch on hardware, HARDWARE-GPU-SMOKE-TEST.md); holds cancel on `visibilitychange` (synthetic in headless) |

## 3. Defect found by the stability run (fixed)

GSAP's sleeping ticker dispatches a tick **synchronously** when woken (`wake()` → `_tick(2)` in gsap-core 3.15.1). The scheduler used to add a subscriber before attaching to the ticker, so a hold clock subscribing while GSAP slept could be ticked inside its own `subscribeFrame` call, before the controller had stored the unsubscribe function; if that tick finished a restoration, the subscription was orphaned (1 frame subscriber left with every hold idle; 1 failure in 171 stability runs). Fix: attach to the ticker first, then add the subscriber; the hold controller also re-checks after subscribing. A unit test with a ticker that ticks on wake fails on the old order and passes on the fix.

## 4. Ordering and disposal safety

- Writes happen in GSAP's tick; the R3F frame triggered by `invalidate()` renders in the next animation frame, so camera and object updates of one tick are drawn together.
- 3D consumers subscribe in their view's layout effect and unsubscribe on unmount; scene timelines live in the scene's MotionScope and are disposed with the scene; MotionScope guards make late callbacks no-ops. No invalidation reaches a disposed scene.
- The render bridge reports `isAvailable() = false` while the context is lost or the renderer is disposed; requests are refused and counted.

## 5. Continuous scenes

A scene that truly needs every frame still declares `frameMode: "continuous"` (Phase 02.3); motion does not change that path. Motion-driven 3D uses demand rendering, so motion ending returns the renderer to idle automatically.

## 6. Not verified

Frame pacing on hardware with GSAP-driven 3D motion (hardware test covered the renderer only), mobile GPUs, very long sessions.
