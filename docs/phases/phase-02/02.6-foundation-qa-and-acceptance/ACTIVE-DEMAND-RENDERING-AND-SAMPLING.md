# Phase 02.6 — Active Demand Rendering and Sampling (Gate B)

**Result: PASS.**

## 1. Three defects

| # | Previous behaviour | Cause | Correction |
|---|---|---|---|
| B1 | Motion in demand-rendered scenes was never measured, so automatic quality ignored real slowness there | only continuous scenes were sampled | `DemandStream` recognizes invalidations on consecutive motion ticks; frames of such a stream are sampled as `active-demand` |
| B2 | Motion driven by GSAP rendered only every second display frame (73 renders for 145 changes) | the invalidation arrived after the frame had been scheduled, so each request was served one frame late; present since Phase 02.4 | the stream keeps the frame loop alive while motion is active (144 renders for 145 changes) |
| B3 | Two separate updates could be counted as one motion frame pair (never as a sample) | GSAP's clock stops while idle and continues one tick later | a single tick step after a pause is not a stream; a second one is |

## 2. What counts as active

| Situation | Sampled | Verified by |
|---|---|---|
| GSAP timeline, forward and reverse | yes | `sampling.spec.js` |
| ScrollTrigger-driven 3D with native wheel scrolling | yes | `sampling.spec.js` |
| Hold charging | yes; idle after release | `sampling.spec.js` |
| Isolated or sparse invalidations | no | `sampling.spec.js` |
| Idle demand scene, even with a heavy shader | no frames rendered, no downgrade | `quality-hardening.spec.js` |
| Hidden document, context loss | sampler reset; resumes afterwards | `sampling.spec.js` |
| Reduced motion | no sustained stream, nothing sampled | `sampling.spec.js` |

## 3. Hardware evidence

Demand motion rendered 240 of 240 display frames. A real slow load in a demand scene was detected ("p90 27.0 ms … active-demand") and moved High → Balanced. After the motion ended, 0 frames were rendered.

## 4. Limits

- A demand scene animated without GSAP, which invalidates by itself, is not recognized as a stream.
- Artificially throttling the GSAP ticker would still look consecutive. The project does not do this.
