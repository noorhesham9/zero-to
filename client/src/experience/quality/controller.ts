// Adaptive Quality controller (Phase 02.5). Pure TypeScript, clock injected: fully deterministic.
//
// Inputs: the user preference (auto / manual tier), advisory signals (Save-Data, software renderer,
// reduced motion) and valid frame windows from the sampler.
// Output: the EFFECTIVE tier and render scale, with the reasons that produced them.
//
// Policy (PROVISIONAL thresholds, PERFORMANCE-SAMPLING-AND-HYSTERESIS.md):
//   downgrade  p90 > budget × 1.15, sustained for downgradeSustainMs, outside cooldown.
//              In Lite, the adaptive render scale is lowered first (spec: Lite is "adaptive").
//   upgrade    p90 < (budget of the higher tier) × 0.6, sustained for upgradeSustainMs (doubled for
//              every earlier downgrade from that tier), outside cooldown. In Lite the render scale is
//              restored before the tier rises.
//   hysteresis the two thresholds are far apart, so one measurement cannot satisfy both.
//   cooldown   no change of any kind for cooldownMs after a change.
//   oscillation after maxDowngradesPerTier downgrades from the same tier, automatic upgrades to that
//              tier are locked for the session.
// Only valid windows count; an invalid or missing window restarts both sustain timers, so idle,
// hidden, demand-rendered or warming-up periods never trigger a change.
// Manual preference: the tier is the user's choice (no automatic change). It never overrides the
// failure fallbacks owned by the renderer (WebGL unavailable, context loss → DOM-only).

import { QUALITY_PROFILES, cheaperOf, higherTier, lowerTier, tierIndex, type QualityPreference, type QualityProfile, type QualityTier } from "./profiles";
import type { FrameWindow } from "./sampler";

export interface QualityPolicy {
  downgradeFactor: number;
  upgradeFactor: number;
  downgradeSustainMs: number;
  upgradeSustainMs: number;
  cooldownMs: number;
  maxDowngradesPerTier: number;
  liteScaleStep: number;
}

export const DEFAULT_POLICY: QualityPolicy = Object.freeze({
  downgradeFactor: 1.15,
  upgradeFactor: 0.6,
  downgradeSustainMs: 2000,
  upgradeSustainMs: 8000,
  cooldownMs: 4000,
  maxDowngradesPerTier: 2,
  liteScaleStep: 0.15,
});

export interface ControllerSignals {
  saveData: boolean;
  softwareRenderer: boolean | null;
  reducedMotion: boolean;
}

export interface QualityChange {
  at: number;
  from: QualityTier;
  to: QualityTier;
  fromScale: number;
  toScale: number;
  cause: string;
}

export interface QualitySnapshot {
  preference: QualityPreference;
  /** Tier chosen by measurement (auto mode), before caps. */
  automaticTier: QualityTier;
  /** Tier actually applied. */
  effectiveTier: QualityTier;
  /** Render scale actually applied (below the profile value only in adaptive Lite). */
  renderScale: number;
  profile: QualityProfile;
  mode: "auto" | "manual";
  reasons: string[];
  dataSaver: boolean;
  reducedMotion: boolean;
  cooldownUntil: number;
  lockedTiers: QualityTier[];
  history: QualityChange[];
  lastWindow: FrameWindow | null;
  revision: number;
}

export class QualityController {
  private preference: QualityPreference = "auto";
  private automaticTier: QualityTier;
  private liteScale = QUALITY_PROFILES.lite.renderScale;
  private signals: ControllerSignals = { saveData: false, softwareRenderer: null, reducedMotion: false };
  private overSince: number | null = null;
  private underSince: number | null = null;
  private cooldownUntil = 0;
  private readonly downgradesFrom = new Map<QualityTier, number>();
  private readonly locked = new Set<QualityTier>();
  private readonly history: QualityChange[] = [];
  private lastWindow: FrameWindow | null = null;
  private revision = 0;
  private cached: QualitySnapshot | null = null;
  private readonly listeners = new Set<() => void>();
  /** Live subscriptions (diagnostics: leak checks). */
  get listenerCount() {
    return this.listeners.size;
  }
  readonly startReasons: string[];

  constructor(
    initial: { tier: QualityTier; reasons?: string[] },
    private readonly now: () => number = () => performance.now(),
    readonly policy: QualityPolicy = DEFAULT_POLICY,
  ) {
    this.automaticTier = initial.tier;
    this.startReasons = initial.reasons ?? [];
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): QualitySnapshot => {
    if (!this.cached) this.cached = this.compute();
    return this.cached;
  };

  setPreference(preference: QualityPreference) {
    if (preference === this.preference) return;
    const before = this.getSnapshot();
    this.preference = preference;
    this.overSince = null;
    this.underSince = null;
    this.changed(before, `preference: ${preference}`);
  }

  setSignals(signals: Partial<ControllerSignals>) {
    const before = this.getSnapshot();
    this.signals = { ...this.signals, ...signals };
    this.changed(before, "signals");
  }

  /** A sampler window. Ignored in manual mode (no automatic change). */
  observe(window: FrameWindow) {
    this.lastWindow = window;
    const now = this.now();
    if (this.preference !== "auto" || !window.valid) {
      this.overSince = null;
      this.underSince = null;
      this.cached = null;
      return;
    }
    const current = this.capped(this.automaticTier);
    const budget = QUALITY_PROFILES[current].frameBudgetMs;
    if (window.p90 > budget * this.policy.downgradeFactor) {
      this.underSince = null;
      this.overSince ??= now;
      if (now - this.overSince >= this.policy.downgradeSustainMs && now >= this.cooldownUntil) this.downgrade(current, window);
    } else {
      this.overSince = null;
      const target = this.upgradeTarget(current);
      if (target && window.p90 < target.budget * this.policy.upgradeFactor) {
        this.underSince ??= now;
        const required = this.policy.upgradeSustainMs * 2 ** (target.tier ? this.downgradesFrom.get(target.tier) ?? 0 : 0);
        if (now - this.underSince >= required && now >= this.cooldownUntil) this.upgrade(current, window);
      } else this.underSince = null;
    }
    this.cached = null;
  }

  /** Forget sustain timers (renderer reset the sampler: resize, visibility, context loss, ...). */
  interrupt() {
    this.overSince = null;
    this.underSince = null;
  }

  private upgradeTarget(current: QualityTier): { tier: QualityTier | null; budget: number } | null {
    if (current === "lite" && this.liteScale < QUALITY_PROFILES.lite.renderScale) return { tier: null, budget: QUALITY_PROFILES.lite.frameBudgetMs };
    const higher = higherTier(current);
    if (!higher || this.locked.has(higher) || this.capped(higher) !== higher) return null;
    return { tier: higher, budget: QUALITY_PROFILES[higher].frameBudgetMs };
  }

  private downgrade(current: QualityTier, window: FrameWindow) {
    const before = this.getSnapshot();
    if (current === "lite") {
      const next = Math.max(QUALITY_PROFILES.lite.minRenderScale, Math.round((this.liteScale - this.policy.liteScaleStep) * 100) / 100);
      if (next === this.liteScale) {
        this.overSince = null;
        return;
      }
      this.liteScale = next;
    } else {
      const lower = lowerTier(current)!;
      const count = (this.downgradesFrom.get(current) ?? 0) + 1;
      this.downgradesFrom.set(current, count);
      if (count >= this.policy.maxDowngradesPerTier) this.locked.add(current);
      this.automaticTier = lower;
    }
    this.cooldownUntil = this.now() + this.policy.cooldownMs;
    this.overSince = null;
    this.underSince = null;
    this.changed(before, `sustained frame time p90 ${window.p90.toFixed(1)} ms${window.synthetic ? " (synthetic samples)" : ""}`);
  }

  private upgrade(current: QualityTier, window: FrameWindow) {
    const before = this.getSnapshot();
    if (current === "lite" && this.liteScale < QUALITY_PROFILES.lite.renderScale) {
      this.liteScale = Math.min(QUALITY_PROFILES.lite.renderScale, Math.round((this.liteScale + this.policy.liteScaleStep) * 100) / 100);
    } else {
      this.automaticTier = higherTier(current)!;
    }
    this.cooldownUntil = this.now() + this.policy.cooldownMs;
    this.overSince = null;
    this.underSince = null;
    this.changed(before, `sustained headroom p90 ${window.p90.toFixed(1)} ms${window.synthetic ? " (synthetic samples)" : ""}`);
  }

  /** Automatic tier after advisory caps (never applied to a manual choice). */
  private capped(tier: QualityTier): QualityTier {
    let result = tier;
    if (this.signals.saveData) result = cheaperOf(result, "lite");
    if (this.signals.softwareRenderer) result = cheaperOf(result, "balanced");
    return result;
  }

  private compute(): QualitySnapshot {
    const manual = this.preference !== "auto";
    const effectiveTier = manual ? (this.preference as QualityTier) : this.capped(this.automaticTier);
    const reasons: string[] = [];
    if (manual) reasons.push(`manual preference: ${this.preference}`);
    else {
      reasons.push(...this.startReasons);
      if (this.signals.saveData) reasons.push("Save-Data: automatic quality capped at lite, optional assets deferred");
      if (this.signals.softwareRenderer) reasons.push("software renderer: automatic quality capped at balanced");
      if (this.locked.size) reasons.push(`oscillation guard: automatic upgrades to ${[...this.locked].join(", ")} locked`);
    }
    if (this.signals.reducedMotion) reasons.push("reduced motion: continuous rendering off (tier unchanged)");
    const profile = QUALITY_PROFILES[effectiveTier];
    return {
      preference: this.preference,
      automaticTier: this.automaticTier,
      effectiveTier,
      renderScale: effectiveTier === "lite" && !manual ? this.liteScale : profile.renderScale,
      profile,
      mode: manual ? "manual" : "auto",
      reasons,
      dataSaver: this.signals.saveData,
      reducedMotion: this.signals.reducedMotion,
      cooldownUntil: this.cooldownUntil,
      lockedTiers: [...this.locked].sort((a, b) => tierIndex(a) - tierIndex(b)),
      history: this.history.slice(),
      lastWindow: this.lastWindow,
      revision: this.revision,
    };
  }

  private changed(before: QualitySnapshot, cause: string) {
    this.cached = null;
    const after = this.compute();
    if (after.effectiveTier === before.effectiveTier && after.renderScale === before.renderScale && after.reasons.join("|") === before.reasons.join("|") && after.preference === before.preference) return;
    this.revision += 1;
    if (after.effectiveTier !== before.effectiveTier || after.renderScale !== before.renderScale) {
      this.history.push({ at: this.now(), from: before.effectiveTier, to: after.effectiveTier, fromScale: before.renderScale, toScale: after.renderScale, cause });
      if (this.history.length > 50) this.history.shift();
    }
    this.cached = null;
    for (const listener of [...this.listeners]) listener();
  }
}
