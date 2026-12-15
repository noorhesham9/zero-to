# Phase 02.5 — Adaptive Quality Engine Architecture

## 1. Modules (implemented: `client/src/experience/quality/`)

| Module | Role | three.js / DOM |
|---|---|---|
| `profiles.ts` | the four locked tiers, `effectivePixelRatio()` | none |
| `signals.ts` | advisory signals read once, locally: Save-Data, effective type, reduced motion, cores, device memory, DPR, coarse pointer; software-renderer detection from the renderer string | reads browser hints |
| `preferences.ts` | `auto` or manual tier, `localStorage` key `zero-to.experience.quality.v1`; invalid value → `auto`; storage unavailable → memory only | localStorage |
| `sampler.ts` | frame-time windows (time-coverage validity, p50 / p90, warm-up, gaps), synthetic samples labelled | none |
| `controller.ts` | effective tier and render scale from preference, signals and valid windows; hysteresis, cooldown, oscillation lock, history with causes | none (clock injected) |
| `qualityRuntime.ts` | the one controller, sampler and preference of the application | lazy (renderer runtime and labs only) |

The controller and sampler are pure and deterministic (clock injected): `tests/unit/quality-engine.test.ts`, 15 tests.

## 2. Integration (implemented, tested)

- **Sampler feed:** the renderer's single R3F frame loop calls `frameSampler.frame(now)` **only while the frameloop is `always`** (continuous scenes). Demand-rendered scenes are never sampled, so an idle static scene can never look like a slow one. No new loop, timer or listener per scene.
- **Resets:** the sampler is reset (and the controller's sustain timers interrupted) on context loss, context restoration, visibility change, viewport resize and after each quality application, so the windows around those events are never judged.
- **Application:** `RendererRuntime.applyQuality()` subscribes to the controller and calls R3F `state.setDpr(effectivePixelRatio(profile, devicePixelRatio, scale))`. That changes only the drawing-buffer size of the **same** renderer, canvas and context; `renderCounters.qualityApplications` counts applications. The renderer is never recreated by a quality change (verified: identity unchanged across all tier tests and stress).
- **Assets:** the Scene Director's asset context resolves variants with `profile.assetTier`; scenes hold a `VariantSlot` subscribed to the controller, which swaps variants atomically.
- **Environment reflections and composition masks** are read from the effective profile by the scenes and the composition controller.
- **Backend string:** read locally from the shared context (`WEBGL_debug_renderer_info` when available) and never transmitted.
- **Failure fallbacks stay with the renderer:** WebGL unavailable and context loss → DOM-only, whatever the preference.

## 3. Public interface

```ts
qualityController.getSnapshot(): QualitySnapshot  // preference, automaticTier, effectiveTier, renderScale, profile,
                                                   // mode, reasons[], dataSaver, reducedMotion, cooldownUntil,
                                                   // lockedTiers, history[], lastWindow, revision
qualityController.subscribe(listener): () => void
setQualityPreference("auto" | "ultra" | "high" | "balanced" | "lite")
getPreferenceState(): { preference, persistence: "stored" | "default" | "memory-only", recoveredFromInvalid }
```

No public settings UI exists yet: the native radio group in the quality laboratory is diagnostics only. The final Experience Settings panel is future work.

## 4. Rejected alternatives

- **drei `PerformanceMonitor` / `AdaptiveDpr`:** their own frame callbacks and thresholds would compete with ours and sample demand-rendered idle scenes.
- **`requestAnimationFrame` probe loop:** a second loop that measures the page, not the renderer, and wakes the CPU on static pages.
- **Device-class tiers (mobile = Lite):** rejected by the specification; only advisory hints adjust the start.
