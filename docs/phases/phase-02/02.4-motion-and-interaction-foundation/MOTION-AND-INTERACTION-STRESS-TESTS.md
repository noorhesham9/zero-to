# Phase 02.4 — Motion and Interaction Stress Tests

Diagnostic-foundation stress, not an endurance certification. Counters are compared at equivalent reference states (same lab, same scene, motion idle). Headless Chromium 160, SwiftShader.

## 1. Sequences executed (all passing in the final run and 3 × in the stability run)

| Scenario | Required | Executed | Test |
|---|---|---|---|
| Scene replacements with motion | 30 | **30** (motion lab: composition / unified with playing motion / transition-b / transition-a cycles) + **30** with technical transitions | `stress.spec.js`, `transitions.spec.js` |
| Motion start/cancel cycles | 30 | **30** | `stress.spec.js` |
| Create interactions | 20 | **20** (each completed, then reset) | `stress.spec.js` |
| Decode interactions | 20 | **20** completed | `stress.spec.js` |
| Transform interactions | 20 | **20** completed | `stress.spec.js` |
| Rapid hold re-press cycles | 20 | **20** (press, release, re-press during restoration) + 20 rapid mouse cycles | `stress.spec.js`, `hold.spec.js` |
| Scroll forward/reverse cycles | 20 | **20** | `scroll.spec.js` |
| Hybrid Composition reversals | 20 | **20** | `composition.spec.js` |
| Phase 02.3 GPU stress (repeated) | — | 24 replacements + 10 cancelled preparations | `rendering/resources.spec.js` |

## 2. Counters (`evidence/motion-stress.json`)

| Stage | Owned timelines | Active timelines | Scopes | ScrollTriggers / pin spacers | Frame subscribers | Ownership claims | Progress listeners | Scene-owned resources | Shared | GPU geometries | Textures | Programs | Renderer (canvas/renderer/context) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| reference: unified lab, scene M idle | 0 | 0 | 2 | 0 / 0 | 0 | 0 | 5 | 6 | 0 | 2 | 0 | 2 | 1/1/1 |
| after 30 start/cancel | 0 | 0 | 2 | 0 / 0 | 0 | 0 | 5 | 6 | 0 | 2 | 0 | 2 | 1/1/1 |
| after 30 scene replacements with motion | 0 | 0 | 2 | 0 / 0 | 0 | 0 | 5 | 6 | 0 | 2 | 0 | 2 | 1/1/1 |
| reference: hold lab | 0 | 0 | 1 | 0 / 0 | 0 | 0 | 4 | 6 | 0 | 2 | 0 | 2 | 1/1/1 |
| after 60 holds + 20 re-press cycles | 0 | 0 | 1 | 0 / 0 | 0 | 0 | 4 | 6 | 0 | 2 | 0 | 2 | 1/1/1 |

`rendererCreations` 1 and no pending transition at every stage. "Scene-owned resources 6" = the motion scene's 4 GPU resources + its MotionScope and progress subscriptions registered on its ResourceScope. The 30-transition run ends with scene A's 4 resources (the Phase 02.3 reference), owned timelines equal to the reference and 0 active.

Phase 02.3 GPU stress repeated in this phase (`evidence/gpu-resource-stress.json`): identical to Phase 02.3 — owned 4, shared 2, geometries 2, textures 0, programs 2 at every return to scene A; 0 after the empty route; created = disposed for every kind.

## 3. Interpretation and finding

No unexplained monotonic growth after the fixes. Two defects **were found and fixed** during this phase:
1. completed timelines stayed owned by long-lived scopes (59 after 30 transitions); they are now released unless explicitly retained (GSAP-TIMELINE-LIFECYCLE.md §4);
2. the stability run caught 1 orphaned hold-clock subscription (1 of 171 runs) caused by GSAP's synchronous tick on wake; fixed in the scheduler and the hold controller, with a regression unit test (MOTION-SCHEDULING-AND-RENDER-INTEGRATION.md §3).

Retained by design: completed-but-retained timelines of the unified lab (for reverse; released on cancel or route exit), shader programs while their materials exist, three.js internal caches. `renderer.info` counts objects, not bytes; GPU memory in bytes was not measured.
