# Phase 02.5 — Asset & Adaptive Quality Foundation: Delivery Report

**Status: DELIVERED — AWAITING OWNER ACCEPTANCE.** Not accepted until the owner says so.

**TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.** Every asset in this phase is a self-made diagnostic fixture; no final creative asset was produced.

## 1. Summary

Phase 02.5 adds the infrastructure that future scenes will use to load real assets and adapt rendering quality, on the accepted Phase 02.3–02.4A foundation (one shared canvas, one renderer, Scene Director, motion, holds, Hybrid Composition):

- a typed **Asset Registry** and **Asset Manager** with real GLB, glTF (external dependencies), KTX2 (local Basis transcoder), HDR (RGBE + PMREM), images; prioritized bounded queue; truthful byte progress (indeterminate for unknown sizes); request deduplication; cancellation with shared-consumer safety and late-result disposal; reference-counted leases; bounded LRU cache and eviction; variants with atomic swap; context-loss pause and GPU rebuild;
- an **Adaptive Quality Engine** with Ultra / High / Balanced / Lite, automatic and manual (persisted) preference, effective quality reported separately, a frame sampler fed only by continuous rendering, sustained downgrade, cautious recovery, cooldown and oscillation lock, Save-Data and software-renderer caps, reduced-motion integration; quality changes alter only the drawing-buffer pixel ratio and the asset variant of the **same renderer**;
- integration with scenes, GSAP, ScrollTrigger, transitions, all three hold modes and Hybrid Composition, verified in browsers, on one hardware GPU and under stress;
- a creative-asset production handoff contract for Phase 03.

During repetition testing a real defect was found and corrected: a frame drawn between a context loss and its event made three.js throw while compiling a program on the lost context (ASSET-FAILURE-CONTEXT-LOSS-AND-RECOVERY.md §3).

## 2. Results

| Area | Result | Report |
|---|---|---|
| Pre-phase backup and restore test | verified | LOCAL-GIT-BACKUP-AND-RECOVERY.md |
| Starting baseline | 236 unit; 178 / 1 (known flake) / 15 browser; 93.69 kB | INITIAL-STATE-AND-BASELINE.md |
| Asset Registry and contracts | implemented, unit-tested | ASSET-REGISTRY-AND-CONTRACTS.md |
| GLB / glTF (external deps) | rendered on the shared renderer; partial-failure cleanup | GLB-AND-GLTF-LOADING-VERIFICATION.md |
| KTX2 | real UASTC file transcoded (RGBA8 on SwiftShader, **BC7 on the GTX 1650 SUPER**), rendered, fallback on corrupt file | KTX2-AND-TEXTURE-PIPELINE.md |
| HDR | RGBE + PMREM visibly changes the metallic marker (SwiftShader and hardware, difference 67.7) | HDRI-AND-ENVIRONMENT-MANAGEMENT.md |
| Queue and progress | priorities P00–P04, concurrency 4, aging; real bytes; unknown size indeterminate | ASSET-PRIORITY-QUEUE-AND-REAL-PROGRESS.md |
| Cancellation and deduplication | shared transfer survives one consumer; aborted with the last; queued work never starts | ASSET-CANCELLATION-AND-DEDUPLICATION.md |
| Cache, reference counting, eviction | bounded (24 unused / 96 MiB est.), LRU, active entries protected | CACHE-REFERENCE-COUNTING-AND-EVICTION.md |
| Quality Engine and tiers | four tiers change the real drawing buffer; identity unchanged | ADAPTIVE-QUALITY-ENGINE-ARCHITECTURE.md, QUALITY-PROFILES-AND-DEGRADATION-POLICY.md |
| Sampling and hysteresis | real slow-frame downgrade; synthetic (labelled) recovery and lock; idle demand scenes never sampled | PERFORMANCE-SAMPLING-AND-HYSTERESIS.md |
| Preferences, Save-Data, reduced motion | persisted; Save-Data emulated; reduced motion keeps the tier | EXPERIENCE-PREFERENCES-AND-SAVE-DATA.md |
| Motion, ScrollTrigger, transitions | progress preserved across tier changes | QUALITY-TRANSITIONS-AND-MOTION-INTEGRATION.md |
| Holds and Hybrid Composition | Create persists; Decode / Transform restore; composition aligned; Lite readable DOM | HOLD-AND-HYBRID-COMPOSITION-QUALITY-VERIFICATION.md |
| Failures and context loss | fallbacks; queue pauses; environment rebuilt; readable fallback; defect fixed | ASSET-FAILURE-CONTEXT-LOSS-AND-RECOVERY.md |
| Hardware GPU | GTX 1650 SUPER, ANGLE D3D11: 3 / 3 smoke tests passed | HARDWARE-GPU-AND-RESPONSIVE-VERIFICATION.md |
| Stress | all counters equal before and after (30 replacements, 40 tier changes, 50 acquire/release, 20 shared cancellations, 20 superseded variants, 20 evictions, 30 holds, 20 composition changes) | RESOURCE-STRESS-AND-DISPOSAL-REPORT.md |
| Tests | lint and typecheck clean; 277 unit; 209 passed / 0 failed / 15 skipped browser | AUTOMATED-REGRESSION-AND-INTEGRATION-TESTS.md |
| Bundle | initial 93.70 kB (accepted 93.56 kB, not rebased); renderer 189.02 kB lazy; loaders 0.57–24.55 kB lazy; transcoder 15.14 + 247.53 kB on first KTX2 | PERFORMANCE-AND-BUNDLE-REPORT.md |
| Evidence | 32 screenshots, 15 JSON files, one integrated recording (outside Git) | VISUAL-AND-RUNTIME-EVIDENCE.md |
| Protection | backend, legacy, specification unchanged; no push, no Vercel | LEGACY-BACKEND-PROTECTION-AND-REMAINING-RISKS.md |

## 3. Limitations (not verified or partial)

- One hardware GPU (desktop NVIDIA); no mobile hardware, Safari or Firefox.
- GPU memory in bytes not measured; cache budget uses estimates.
- Save-Data verified by emulation only.
- Quality thresholds are provisional (tuned on diagnostic scenes).
- ETC1S KTX2, Draco / Meshopt and skinned-model cloning not exercised.
- No dedicated test changes quality during a running technical transition (covered indirectly; see QUALITY-TRANSITIONS-AND-MOTION-INTEGRATION.md).
- The Phase 02.4 motion stress test is load-sensitive under full parallel runs (not weakened).
- The final external checkpoint is created after the delivery commits; its verification is reported in the final chat report and recorded outside the repository.

## 4. Recommendation

**READY WITH DOCUMENTED CONDITIONS** for owner review. Phase 02.6 is not started.

Phase 02.6 should run a cross-system acceptance pass before Phase 03: one scene exercising assets + quality + motion + holds + composition + context loss together on more than one GPU (an integrated GPU and a phone), Safari and Firefox smoke checks, a long-session memory soak, Lighthouse / Web Vitals on the public routes, and a decision on cache headers for `/vendor/basis/` before any deployment.
