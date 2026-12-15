// Quality tiers (Phase 02.5). Locked by the Phase 00 Master Specification §10: Ultra, High,
// Balanced, Lite. The render-scale targets below sit inside the specification's starting ranges;
// the exact measured thresholds are PROVISIONAL and will be tuned against real cinematic scenes
// (QUALITY-PROFILES-AND-DEGRADATION-POLICY.md).
//
// Degradation order (specification): internal render resolution / DPR → particles →
// shadows / reflections → post-processing / shaders → geometry / LOD → Lite.
// Only the capabilities that exist today are applied by the foundation: render scale and DPR cap,
// asset variant (geometry / LOD and texture size), environment reflections and composition masks.
// Particles, shadows and post-processing are declared so future scenes read one contract, but no
// scene uses them yet.
//
// Never reduced by any tier: semantic text, controls, business content or access.

export const QUALITY_TIERS = ["ultra", "high", "balanced", "lite"] as const;
export type QualityTier = (typeof QUALITY_TIERS)[number];
export type QualityPreference = "auto" | QualityTier;

export const isQualityTier = (value: unknown): value is QualityTier => typeof value === "string" && (QUALITY_TIERS as readonly string[]).includes(value);

export interface QualityProfile {
  tier: QualityTier;
  /** Internal render scale applied to the device pixel ratio (specification "render scale target"). */
  renderScale: number;
  /** Device-pixel-ratio cap before the render scale is applied. */
  maxDpr: number;
  /** Lowest accepted render scale when adaptive (Lite only); equals renderScale otherwise. */
  minRenderScale: number;
  /** Frame-time budget the controller defends, in milliseconds (FPS goal of the specification). */
  frameBudgetMs: number;
  /** Which asset variant family a scene should request (geometry / LOD and texture resolution). */
  assetTier: QualityTier;
  /** Image-based lighting and reflections. */
  environmentReflections: boolean;
  /** Hybrid composition: masks need a live 3D silhouette; "dom" keeps the full readable headline. */
  composition: "masked" | "dom";
  /** Declared for future scenes (no scene uses them in Phase 02.5). */
  future: { particles: number; shadows: boolean; postProcessing: boolean };
}

export const QUALITY_PROFILES: Readonly<Record<QualityTier, QualityProfile>> = Object.freeze({
  ultra: Object.freeze({
    tier: "ultra",
    renderScale: 1,
    maxDpr: 2,
    minRenderScale: 1,
    frameBudgetMs: 1000 / 55,
    assetTier: "ultra",
    environmentReflections: true,
    composition: "masked",
    future: { particles: 1, shadows: true, postProcessing: true },
  }),
  high: Object.freeze({
    tier: "high",
    renderScale: 0.85,
    maxDpr: 2,
    minRenderScale: 0.85,
    frameBudgetMs: 1000 / 55,
    assetTier: "high",
    environmentReflections: true,
    composition: "masked",
    future: { particles: 0.6, shadows: true, postProcessing: false },
  }),
  balanced: Object.freeze({
    tier: "balanced",
    renderScale: 0.65,
    maxDpr: 1.5,
    minRenderScale: 0.65,
    frameBudgetMs: 1000 / 30,
    assetTier: "balanced",
    environmentReflections: false,
    composition: "masked",
    future: { particles: 0.25, shadows: false, postProcessing: false },
  }),
  lite: Object.freeze({
    tier: "lite",
    renderScale: 0.5,
    maxDpr: 1,
    minRenderScale: 0.35,
    frameBudgetMs: 1000 / 30,
    assetTier: "lite",
    environmentReflections: false,
    composition: "dom",
    future: { particles: 0, shadows: false, postProcessing: false },
  }),
});

/** Ordered from most to least expensive. */
export const tierIndex = (tier: QualityTier) => QUALITY_TIERS.indexOf(tier);
export const lowerTier = (tier: QualityTier): QualityTier | null => QUALITY_TIERS[tierIndex(tier) + 1] ?? null;
export const higherTier = (tier: QualityTier): QualityTier | null => (tierIndex(tier) > 0 ? QUALITY_TIERS[tierIndex(tier) - 1] : null);
export const cheaperOf = (a: QualityTier, b: QualityTier): QualityTier => (tierIndex(a) >= tierIndex(b) ? a : b);

/** Device pixel ratio the renderer should use for a tier (no renderer recreation is needed). */
export function effectivePixelRatio(profile: QualityProfile, devicePixelRatio: number, adaptiveScale = profile.renderScale): number {
  const scale = Math.min(profile.renderScale, Math.max(profile.minRenderScale, adaptiveScale));
  const ratio = Math.min(Math.max(devicePixelRatio, 1), profile.maxDpr) * scale;
  return Math.round(ratio * 1000) / 1000;
}
