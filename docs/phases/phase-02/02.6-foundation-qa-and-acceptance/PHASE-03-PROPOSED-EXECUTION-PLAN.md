# Phase 02.6 — Phase 03 Proposed Execution Plan

> **PROPOSAL ONLY — NOT AUTHORIZED.** This document does not start Phase 03 or any part of it. The owner must accept the Foundation and send a separate authorization prompt. Phase 04 is not authorized either.

The master scope of Phase 03, "Signature Asset & Art Direction Lab", is unchanged: Living Zero, core, portal, pattern, particle system, chrome and glass, hero environment and lighting, mobile composition and optimized variants, ending in an artistic gate. The split below is only a proposed order of work.

| Step | Inputs | Expected outputs | Astra | Claude | Technical checks | Owner gate |
|---|---|---|---|---|---|---|
| **03.0** Creative Direction and Reference Review | Master Specification, original logo master, CREATIVE-PRODUCTION-HANDOFF-ASTRA-CLAUDE.md | approved reference set, constraints list | mood, references, direction | feasibility notes, budget check | provenance of every reference; no KPR material | direction approved |
| **03.1** Living Zero Shape Exploration | 03.0, logo vector | several shape concepts, then one selected shape | sketches and concepts | untextured 3D studies in the browser | derives from the logo; openings and fragments described; triangle estimate per tier | shape approved |
| **03.2** Materials and Texture Library | 03.1 | chrome, cobalt, glass, matte and wireframe definitions | material references | PBR parameters, maps, KTX2 encoding | role and colour-space check; ETC1S decision with a fixture | materials approved |
| **03.3** Lighting and Environment | 03.2 | light rig, environment map, background architecture | lighting direction | HDR preparation, PMREM use, fallback posters | size limits; regeneration after context loss | look approved |
| **03.4** Transformation States | 03.1–03.3 | idle, charging, completed and restored states for Create; portal and fragments | state storyboards | progress-driven implementation studies | reversible at any progress; Create persists, Decode and Transform restore | states approved |
| **03.5** Typography and Hybrid Composition | 03.1, font candidates and licences | selected fonts; silhouette prototype | type direction | PHASE-03-COMPLEX-GEOMETRY-SILHOUETTE-BRIEF.md S1–S10 | semantic text, contrast, font cost, frame budget | fonts and silhouette approved |
| **03.6** Cinematic Storyboards | 03.1–03.5 | desktop and portrait boards for intro and hero | storyboards | timing and camera feasibility | 3.5 s intro target, skip and fallback covered | boards approved |
| **03.7** Technical Asset Production | approved 03.1–03.6 | final models, textures and environments in all variants | review | production, optimization, registration | PRODUCTION-ASSET-DELIVERY-CONTRACT.md section 7 | asset list approved |
| **03.8** Browser Integration and Visual Review | 03.7 | laboratory scene in the real engine, stills and video | critique | integration, tuning of tier thresholds | hardware frame times, stress and soak with real assets, at least one physical phone | review passed |
| **03.9** Final Art Direction Acceptance | 03.8 | evidence package | final art statement | final report | full regression, budgets, licences complete | **artistic gate** |

## Dependencies and order

- 03.1 blocks 03.2, 03.4 and 03.5. The silhouette technique cannot be chosen before the shape is approved.
- 03.2 and 03.3 can overlap. 03.6 can start as a draft once the shape is approved.
- 03.7 must not start before the shape, materials and states are approved.

## Owner inputs needed before 03.0

1. Formal acceptance of the Foundation and a Phase 03 authorization prompt.
2. The official logo master file.
3. How Astra's work will be delivered, and under which licence terms.
4. Any existing brand guidelines.
5. A decision on physical test devices (one iPhone or iPad and one Android phone recommended).
