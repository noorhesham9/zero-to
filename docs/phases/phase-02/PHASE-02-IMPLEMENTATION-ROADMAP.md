# Phase 02 — Implementation roadmap (Foundation & Experience Engine, subdivided)

| Field | Value |
|---|---|
| Approved | 2026-12-11 by the owner (Phase 02.0 authorization prompt) |
| Branch | `main` in `C:\workspace\zero-to` ([amendment](../../decisions/2026-12-11-REPOSITORY-STRATEGY-AMENDMENT.md)) |
| Base | `518bc6898e04b1297e01b6b9b53155fce294c52f` |
| Rule | Each sub-phase needs its own explicit owner authorization. Stop after each report. No automatic progression. |

Phase 02 in the Master Specification (§12) delivers:

- app shell, design tokens and routing
- minimal scene lifecycle and the shared Canvas
- normalized progress
- asset manager, hold state machine and quality controller
- fallbacks
- build, typecheck and an integration smoke test

The work is split into seven sub-phases. The Phase 02 scope and its acceptance gate are unchanged; only the sequence is finer.

| Sub-phase | Title | Status | Intended scope (not a claim of completion) |
|---|---|---|---|
| **02.0** | Preservation, Selective Cleanup & Baseline Preparation | **ACCEPTED WITH DOCUMENTED CONDITIONS** ([record](02.0-preservation-and-baseline/PHASE-02.0-OWNER-ACCEPTANCE.md)) | External backup; classification and cleanup of the previous redesign; documentation; baseline validation; local commit |
| **02.1** | Dependencies & Build Foundation | **ACCEPTED WITH DOCUMENTED CONDITIONS** ([record](02.1-dependencies-and-build-foundation/PHASE-02.1-OWNER-ACCEPTANCE.md)) | Verify then install the approved stack (TypeScript with `allowJs`, three, R3F 8.x, Drei 9.x, GSAP, Zustand, Vitest, Playwright; reuse React Router 7.6.3, updated within 7.x to 7.18.7 for security in 02.1); remove Pricing and legacy UI libraries no longer used; one lockfile; scripts for typecheck, test and bundle size |
| **02.2** | Application Shell & Design System | **ACCEPTED WITH DOCUMENTED CONDITIONS** ([record](02.2-application-shell-and-design-system/PHASE-02.2-OWNER-ACCEPTANCE.md)) | DOM and Canvas layer shell, routes and SPA-ready routing, design tokens (Chromatic Multiverse palette, typography candidates), focus, skip link and accessibility utilities, verified-content manifests |
| **02.3** | Shared Canvas & Scene Lifecycle | **ACCEPTED WITH DOCUMENTED CONDITIONS** ([record](02.3-shared-canvas-and-scene-lifecycle/PHASE-02.3-OWNER-ACCEPTANCE.md)) | One persistent Canvas host, scene registration contract (prepare, enter, update, exit, cancel, dispose), WebGL-failure DOM fallback, context loss |
| **02.4** | Motion, Interaction & Hybrid Composition Foundation | **ACCEPTED WITH DOCUMENTED CONDITIONS** ([record](02.4-motion-and-interaction-foundation/PHASE-02.4-OWNER-ACCEPTANCE.md)), including the Hybrid Composition Foundation ([amendment](../../decisions/2026-12-14-HYBRID-COMPOSITION-SCOPE-AMENDMENT.md)). **02.4A — Targeted Visual Fallback Correction: ACCEPTED WITH DOCUMENTED CONDITIONS** ([record](02.4A-visual-fallback-correction/PHASE-02.4A-OWNER-ACCEPTANCE.md)) | Thin GSAP/ScrollTrigger wrapper, normalized progress, hold state machine with **persistent Create** and **temporary Decode/Transform** modes, plus tests for each mode; plus a functional Hybrid Composition Foundation (3D in front of and behind selected typography, one shared renderer) |
| **02.5** | Asset & Adaptive Quality Foundation | **ACCEPTED WITH DOCUMENTED CONDITIONS** ([record](02.5-asset-and-adaptive-quality-foundation/PHASE-02.5-OWNER-ACCEPTANCE.md)); Adaptive Quality Engine provisionally accepted pending 02.6 | Asset manager with real progress, Quality Engine tiers (Ultra/High/Balanced/Lite) seeded by the preserved capability checks, reduced-motion and Save-Data handling |
| **02.6** | Foundation QA, Hardening & Acceptance | **ACCEPTED WITH DOCUMENTED CONDITIONS** ([record](02.6-foundation-qa-and-acceptance/PHASE-02.6-OWNER-ACCEPTANCE.md)); complete Phase 02 Foundation accepted at `0ad9ce5`; Adaptive Quality Engine accepted with provisional thresholds | Build, typecheck, unit and integration smoke tests, cancellation and disposal checks, DOM works without WebGL, bundle budget report; hardening of the Adaptive Quality Engine; Phase 02 acceptance gate |

Phase 02 acceptance gate (spec §12, adapted by the amendment): build and typecheck pass; integration smoke test; cancellation and disposal; DOM works without WebGL; the three hold behaviours tested distinctly; no final-Hero claim; no change to `old-zeroto` or existing deployments.

Phase 02 Foundation: **ACCEPTED WITH DOCUMENTED CONDITIONS** on 2026-12-16 at `0ad9ce5756d841076989ff9df444eb4cff0aa055` ([record](02.6-foundation-qa-and-acceptance/PHASE-02.6-OWNER-ACCEPTANCE.md)). Initial bundle baseline stays 93.56 kB.

Phase 03 and every later phase: NOT AUTHORIZED. Phase 03 technical implementation needs a separate authorization; its Complex Geometry Silhouette prototype is mandatory.

Deferred outside Phase 02 until separately authorized: all Vercel and deployment work (R01, SPA rewrite on hosting, cache headers, staging) and contact backend remediation (R02, B1–B9).
