# Phase 02.6 — Foundation Architecture and Traceability

## 1. Subsystem map

| Subsystem | Location (`client/src/`) | Responsibility |
|---|---|---|
| Application shell, routes, design tokens | `app/`, `components/`, `content/`, `features/`, `styles/` | semantic DOM, navigation, menu, focus, theme; works without WebGL |
| Shared renderer | `experience/rendering/` | one canvas, one `WebGLRenderer`, one context; loading, failure, loss and restoration states |
| Scene Director | `experience/scenes/` | prepare, enter, update, exit, cancel; the latest request wins; transitions |
| Resource ownership | `experience/resources/` | scopes and a ledger for everything disposable |
| Motion | `experience/motion/` | GSAP as the only clock, normalized progress, ownership of animated properties, ScrollTrigger |
| Holds | `experience/interactions/` | one state machine with three modes: Create persists; Decode and Transform restore |
| Hybrid Composition | `experience/composition/` | DOM headline, decorative front layer, circular mask |
| Assets | `experience/assets/` | typed registry, priority queue, shared ownership, cancellation, bounded cache, variant slots |
| Adaptive quality | `experience/quality/` | tiers, sampling, upgrade and downgrade policy, preferences |
| Diagnostics | `experience/diagnostics/`, `features/*-lab/` | laboratories; diagnostics builds only |

## 2. Structural audit

| Property | Result |
|---|---|
| Modules analysed; runtime import cycles | 110; 0 |
| Modules in the initial entry | 34, of which 6 belong to the experience layer (light contracts and stores, no three.js or GSAP) |
| Diagnostic or laboratory modules in the initial entry | 0 |
| Creation points | one `WebGLRenderer`, one `useFrame` loop, one GSAP ticker, one bounded refresh probe |
| Repeating timers | diagnostics only |

## 3. Requirements traceability

Environment codes: **U** unit tests, **S** Chromium with the software renderer, **H** Chrome on a GTX 1650 SUPER, **E** Edge, **F** Firefox. Reports named without a path are in this folder. "Previous record" is the owner acceptance of that sub-phase.

| Sub-phase | Specification | Requirement | Implementation | Current test | Environment | Result | Remaining limitation, responsible phase |
|---|---|---|---|---|---|---|---|
| 02.0 | §13; repository amendment 2026-12-11 | verified backups, legacy freeze | external checkpoints | LOCAL-GIT-BACKUP-AND-RECOVERY.md; LEGACY-BACKEND-AND-DEPLOYMENT-PROTECTION.md | Git | PASS (re-verified) | — |
| 02.1 | 00.17, §11 | approved stack, reproducible install | `client/package.json`, lockfile | CLEAN-INSTALL-AND-REPRODUCIBILITY.md; `foundation-dependencies.test.ts` | U | PASS (re-verified) | none added in 02.6 |
| 02.2 | 00.4, 00.14, §11 | shell, routes, tokens, menu, skip link | `app/`, `components/`, `styles/` | `home`, `routing`, `shell`, `contact` specs | S E F | PASS (re-verified) | final fonts: 03; screen reader: 13; hosting rewrite: deployment |
| 02.3 | 00.17, §11 | one persistent canvas, lifecycle, loss and fallback | `experience/rendering/`, `experience/scenes/` | `tests/e2e/rendering/`; SHARED-CANVAS-AND-SCENE-LIFECYCLE-REGRESSION.md | U S H E F | PASS (re-verified) | restoration limited to 5 s and 3 losses per page load |
| 02.4 | 00.2, 00.9, §6 | synchronized motion, native scroll, three holds | `experience/motion/`, `experience/interactions/` | `tests/e2e/motion/`; MOTION-INTERACTION-AND-SCROLL-REGRESSION.md | U S H E F | PASS (re-verified) | eight final transitions: 05; physical touch: 12 |
| 02.4 | 00.5; hybrid-composition amendment 2026-12-14 | text and 3D interleaving | `experience/composition/` | `composition.spec.js`; HYBRID-COMPOSITION-AND-VISUAL-FALLBACK-REGRESSION.md | S H E F | PASS for circular silhouettes | complex silhouettes: 03 (mandatory prototype) |
| 02.4A | correction authorized by the owner | no white, unreadable fallback | `rendererState.ts` (`sceneVisualOf`) | `fallback.spec.js` | U S H F | PASS (re-verified) | contrast over live final scenes: 03 and later |
| 02.5 | 00.17, §11 | typed assets, real progress, cancellation, shared ownership | `experience/assets/` | `tests/e2e/assets/`; ASSET-MANAGEMENT-AND-RESOURCE-OWNERSHIP-REGRESSION.md | U S H E F | PASS (re-verified) | ETC1S, Draco, Meshopt, skinned models: 03 |
| 02.5 | 00.16 | four tiers, automatic default, safe recovery | `experience/quality/` | ADAPTIVE-QUALITY-HARDENING-REPORT.md | U S H | PASS after Gates A and B | tuning on real scenes: 03.8 and 12 |
| 02.6 | §12 acceptance gate | integration, stress, soak, browsers, accessibility, performance | test suites only | PHASE-02.6-ACCEPTANCE-CHECKLIST.md | all | see checklist | Safari, physical devices, field metrics |

**Re-verified** means tested again in this phase. Nothing is marked PASS from an earlier record alone.

## 4. Known design properties

- An older, cancelled scene preparation may close its resource scope twice (cancellation and late discard). The second close does nothing and is counted as `repeatedDisposals`.
- Scene modules publish information when they **enter**, not while preparing (see CORRECTIVE-CHANGES-AND-DECISION-LOG.md, C7).
