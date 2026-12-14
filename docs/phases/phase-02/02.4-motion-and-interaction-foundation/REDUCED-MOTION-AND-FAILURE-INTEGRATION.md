# Phase 02.4 — Reduced Motion and Failure Integration

## 1. Reduced motion (`prefers-reduced-motion: reduce`, initial and live changes)

| Area | Behaviour | Verified |
|---|---|---|
| Scroll-driven motion | no ScrollTrigger, no pin; final state shown; content by ordinary scrolling | B (0 triggers, 0 spacers, progress 1) |
| Diagnostic transitions | phases take 0 s (cut) | U (driver with reduced motion) |
| Hold charging | still timed (input feedback); progress ring stays | U |
| Hold restoration | immediate, no animated reversal | U |
| Reduced-motion change during a hold | cancels (`reduced-motion-changed`) | U, B |
| Hybrid Composition | `reduced-motion` mode: no masks, no back layer, full headline | B |
| Scene entry / ambient | not started; entry state set to final | code (DiagnosticMotionScene `enter`) |
| Continuous renderer scenes | unchanged from 02.3 (static under reduced motion) | 02.3 tests still pass |

The labs read the preference through `useSyncExternalStore` on the media query, so a change while active re-creates the affected motion with the new setting. No quality tiers or settings UI were added.

## 2. Visibility and blur

- Hidden document: GSAP's ticker (requestAnimationFrame) stops in hidden tabs; the renderer goes to `never` (real tab switch verified on hardware); holds cancel unfinished/temporary states; the hold clock's 100 ms step clamp prevents a long gap from completing a hold.
- Window blur: holds cancel (`window-blur`); timelines are not paused by blur (only by visibility).

## 3. Context loss and restoration (reuses the Phase 02.3 bounded policy)

| Concern | Behaviour | Verified |
|---|---|---|
| Rendering-dependent motion | render requests refused while lost; DOM motion continues and completes | B (unified) |
| Invalid GPU resources | the director suspends: active scene disposed, its MotionScope disposed (scene timelines stop), pending preparation and running transition phases aborted | B (transitions, ownership), U |
| Temporary interactions | holds cancel (`context-lost`), during charging and during restoration | B |
| Hybrid Composition | switches to `dom-only` (masks off, full text) | B |
| After restoration | only the latest requested scene is prepared; its 3D consumers re-read the current progress (lime cube at progress 1); composition returns to `hybrid` at its current progress; holds do **not** resume (a new interaction is required) | B |
| Stale callbacks | MotionScope guards and unsubscribed consumers: nothing writes into restored resources from before the loss | U, B |

No competing recovery path was added; timeout, loss limit and retry policy are Phase 02.3's.

## 4. DOM-only operation

With no canvas (`/__motion-lab/dom`) or failed WebGL, DOM motion, holds and their alternatives, scroll progress and the composition's readable fallback all work. Screenshot: `15-composition-dom-only-fallback.jpg`, `16-context-loss-composition-dom-only.jpg`, `02-dom-only-motion-no-canvas.jpg`.
