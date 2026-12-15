# Phase 02.5 — Quality Transitions and Motion Integration

## 1. What a quality change does (implemented)

1. The controller publishes a new snapshot (one notification, outside React state).
2. `RendererRuntime.applyQuality()` sets the drawing-buffer pixel ratio with `state.setDpr` on the **same** renderer; the sampler is reset.
3. Each scene's `VariantSlot` requests the variant for the new asset tier. The current variant stays on screen until the new one is **ready**; the view then commits it and the previous lease is released (atomic swap; superseded requests are released and, if still transferring, aborted).
4. Scenes read `environmentReflections`; the composition controller reads `composition` (masked / DOM).

Nothing in a quality change touches GSAP timelines, ScrollTriggers, the Hold State Machine, the normalized progress values or the Scene Director's active scene. Those systems own their state; quality only changes how frames are drawn.

## 2. Evidence (`tests/e2e/assets/integration.spec.js`, headless Chromium)

| Scenario | Previous → new quality | Motion / interaction result | Renderer result |
|---|---|---|---|
| GSAP timeline playing forward | Balanced → Ultra → High → Balanced at progress 0.15 / 0.30 / 0.45 | progress never decreases; reaches exactly 1 | identity unchanged |
| GSAP timeline playing in reverse | → High below 0.5 | progress never increases; reaches exactly 0; 0 active timelines afterwards | identity unchanged |
| ScrollTrigger pinned section mid-scroll | → Ultra → Lite | `scrollY` unchanged, trigger start/end unchanged, progress within 0.01; further wheel input moves progress forward and back | identity unchanged |
| Hybrid Composition at progress 0.42 | Ultra, High, Balanced | mask centre and radius within 1.5 px of the rendered silhouette at each tier; silhouette alpha 255 at the centre, 0 just outside | pose in CSS px identical at every tier |
| Hybrid Composition | → Lite | DOM-only, no mask, readable (contrast checked) | same renderer |
| Holds (see HOLD-AND-HYBRID-COMPOSITION-QUALITY-VERIFICATION.md) | Ultra, Lite, Balanced, High during charging / completed / restoring | semantics preserved per mode | same renderer |
| Context loss with assets | High (environment applied) | queue paused; DOM-only composition readable; no white frame | same canvas; GPU generation +1; environment rebuilt |

Evidence: `evidence/17-quality-change-during-gsap.jpg`, `quality-during-gsap.json`, `21-composition-quality-aligned.jpg`, `21b-composition-lite-dom.jpg`, `composition-quality.json`.

Stress: 40 tier changes, 20 composition quality changes, 30 hold cycles with quality changes — RESOURCE-STRESS-AND-DISPOSAL-REPORT.md.

## 3. Technical transitions

Scene transitions (Phase 02.4 technical transition lifecycle) are request-token driven and do not read the quality tier; a quality change during a transition changes only the pixel ratio and the variant requested by the incoming scene. The scene-replacement stress (30 replacements with loaded assets, quality changes in between) returned to identical counters. A dedicated "quality change exactly during a technical transition" browser test was **not** written; this is covered only indirectly.

## 4. Limitations

- A variant swap can take one frame longer than the pixel-ratio change (the new variant must be ready); during that time the previous variant is shown at the new resolution, by design.
- Not tested on Safari / Firefox.
