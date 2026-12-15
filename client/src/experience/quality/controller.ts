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
//
// Phase 02.6 hardening (Gate A, AUTOMATIC-QUALITY-UPGRADE-AND-REFRESH-RATE.md):
//   Defect: the upgrade rule above needs p90 < 18.18 × 0.6 = 10.9 ms for Balanced→High and
//   High→Ultra. A display-synchronized frame cannot be shorter than the refresh interval (16.7 ms at
//   60 Hz, 13.3 ms at 75 Hz, 11.1 ms at 90 Hz), so automatic recovery was impossible on those
//   displays however cheap the frame was. The rule is kept (it still applies at 120 Hz and above),
//   and a refresh-aware rule is added:
//   refresh-aware upgrade  the window carries the estimated display refresh interval R and the p90
//              of the CPU-side render submission time C. Headroom = the display can meet the target
//              tier's budget (R ≤ budget) AND frames keep the display cadence (p90 ≤ R ×
//              cadenceTolerance) AND C ≤ R × cpuHeadroomFactor, sustained for upgradeSustainMs (with
//              the same back-off). CPU submission time is not GPU execution time, so the upgrade is a
//              TRIAL:
//   trial      for trialMs of valid evidence after the change, the new tier is watched. Frames
//              that miss the budget for trialRollbackSustainMs roll it back at once (the cooldown does
//              not delay a rollback). A rollback counts as a downgrade from that tier: the next attempt
//              needs twice the sustain time and the second failure locks the tier (oscillation guard).
//              Interruptions (hidden tab, context loss, resize, quality change) pause the trial;
//              invalid windows are not evidence. A manual preference or a new cap cancels it.
//   budgets    the downgrade rule always uses the tier's own budget, never the cadence estimate: R can
//              only be over-estimated (a loaded page presents frames slower than the display), and a
//              relaxed budget would hide a real slowdown. The same bias is why an upgrade needs
//              R ≤ target budget. Consequence: a display slower than 55 Hz settles at Balanced.
//   window gaps  a gap of more than windowGapMs between windows (idle demand rendering, paused
//              sampling) restarts the sustain timers, so one window after an idle period can never
//              complete a sustain period that began before it.
//   Without a cadence estimate (R unknown) or a CPU cost (C unknown) only the original rule applies.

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
  /** p90 may exceed the refresh interval by this factor and still count as "on cadence". */
  cadenceTolerance: number;
  /** CPU-side render cost must stay below this fraction of the frame interval for an upgrade. */
  cpuHeadroomFactor: number;
  /** Valid evidence an upgrade trial needs before it is confirmed. */
  trialMs: number;
  /** Over-budget time that rolls a trial back (shorter than downgradeSustainMs). */
  trialRollbackSustainMs: number;
  /** Larger gaps between windows restart the sustain timers. */
  windowGapMs: number;
}

export const DEFAULT_POLICY: QualityPolicy = Object.freeze({
  downgradeFactor: 1.15,
  upgradeFactor: 0.6,
  downgradeSustainMs: 2000,
  upgradeSustainMs: 8000,
  cooldownMs: 4000,
  maxDowngradesPerTier: 2,
  liteScaleStep: 0.15,
  cadenceTolerance: 1.2,
  cpuHeadroomFactor: 0.5,
  trialMs: 6000,
  trialRollbackSustainMs: 1000,
  windowGapMs: 1500,
});

export interface QualityTrial {
  from: QualityTier;
  to: QualityTier;
  startedAt: number;
  /** Valid evidence collected so far (ms). */
  evidenceMs: number;
}

export interface TrialOutcome {
  at: number;
  from: QualityTier;
  to: QualityTier;
  outcome: "confirmed" | "rolled-back" | "cancelled";
  evidenceMs: number;
  detail: string;
}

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
  /** Running upgrade trial, if any. */
  trial: QualityTrial | null;
  /** Recent trial results (bounded). */
  trialOutcomes: TrialOutcome[];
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
  private lastObservedAt: number | null = null;
  private trial: QualityTrial | null = null;
  private trialLastAt: number | null = null;
  private readonly trialOutcomes: TrialOutcome[] = [];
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
    if (preference !== "auto") this.cancelTrial(`manual preference: ${preference}`);
    this.preference = preference;
    this.overSince = null;
    this.underSince = null;
    this.changed(before, `preference: ${preference}`);
  }

  setSignals(signals: Partial<ControllerSignals>) {
    const before = this.getSnapshot();
    this.signals = { ...this.signals, ...signals };
    if (this.trial && this.capped(this.trial.to) !== this.trial.to) this.cancelTrial("capped by signals");
    this.changed(before, "signals");
  }

  /** A sampler window. Ignored in manual mode (no automatic change). */
  observe(window: FrameWindow) {
    this.lastWindow = window;
    const now = this.now();
    // Gaps are measured in SAMPLE time (window.at): a stalled main thread that delivers windows late
    // but without a hole in the samples is not a gap; an idle demand renderer is.
    // Frames slower than the gap limit are continuous evidence: one measured interval spans the gap.
    const gap = this.lastObservedAt === null ? null : window.at - this.lastObservedAt;
    this.lastObservedAt = window.at;
    if (gap !== null && gap > Math.max(this.policy.windowGapMs, window.lastMs ?? 0)) {
      this.overSince = null;
      this.underSince = null;
    }
    if (this.preference !== "auto" || !window.valid) {
      this.overSince = null;
      this.underSince = null;
      if (this.trial) this.trialLastAt = window.at;
      this.cached = null;
      return;
    }
    const current = this.capped(this.automaticTier);
    const over = window.p90 > QUALITY_PROFILES[current].frameBudgetMs * this.policy.downgradeFactor;
    if (this.trial) {
      this.observeTrial(window, over, now);
      this.cached = null;
      return;
    }
    if (over) {
      this.underSince = null;
      this.overSince ??= now;
      if (now - this.overSince >= this.policy.downgradeSustainMs && now >= this.cooldownUntil) this.downgrade(current, window);
    } else {
      this.overSince = null;
      const target = this.upgradeTarget(current);
      const headroom = target ? this.headroom(window, target.budget) : null;
      if (target && headroom) {
        this.underSince ??= now;
        const required = this.policy.upgradeSustainMs * 2 ** (target.tier ? this.downgradesFrom.get(target.tier) ?? 0 : 0);
        if (now - this.underSince >= required && now >= this.cooldownUntil) this.upgrade(current, window, headroom);
      } else this.underSince = null;
    }
    this.cached = null;
  }

  /** Why this window shows headroom for a tier with the given budget, or null. */
  private headroom(window: FrameWindow, targetBudget: number): string | null {
    if (window.p90 < targetBudget * this.policy.upgradeFactor) return `absolute headroom: p90 ${window.p90.toFixed(1)} ms < ${(targetBudget * this.policy.upgradeFactor).toFixed(1)} ms`;
    const refresh = window.refreshMs ?? null;
    const cpu = window.cpuP90 ?? null;
    if (refresh === null || cpu === null || refresh > targetBudget) return null;
    const onCadence = window.p90 <= refresh * this.policy.cadenceTolerance;
    const cpuLimit = refresh * this.policy.cpuHeadroomFactor;
    if (!onCadence || cpu > cpuLimit) return null;
    return `refresh-aware headroom: p90 ${window.p90.toFixed(1)} ms on a ${refresh.toFixed(1)} ms display cadence, CPU render p90 ${cpu.toFixed(1)} ms ≤ ${cpuLimit.toFixed(1)} ms`;
  }

  private observeTrial(window: FrameWindow, over: boolean, now: number) {
    const trial = this.trial!;
    const gap = this.trialLastAt === null ? 0 : window.at - this.trialLastAt;
    this.trialLastAt = window.at;
    if (gap > 0 && gap <= this.policy.windowGapMs) trial.evidenceMs += gap;
    if (over) {
      this.overSince ??= now;
      if (now - this.overSince >= this.policy.trialRollbackSustainMs) {
        this.rollback(window);
        return;
      }
    } else this.overSince = null;
    if (trial.evidenceMs >= this.policy.trialMs) {
      this.recordTrial("confirmed", `confirmed after ${Math.round(trial.evidenceMs)} ms of valid evidence (last p90 ${window.p90.toFixed(1)} ms)`);
      this.trial = null;
      this.trialLastAt = null;
      this.overSince = null;
      this.underSince = null;
      this.revision += 1;
      for (const listener of [...this.listeners]) listener();
    }
  }

  private rollback(window: FrameWindow) {
    const trial = this.trial!;
    const before = this.getSnapshot();
    const count = (this.downgradesFrom.get(trial.to) ?? 0) + 1;
    this.downgradesFrom.set(trial.to, count);
    if (count >= this.policy.maxDowngradesPerTier) this.locked.add(trial.to);
    this.automaticTier = trial.from;
    const detail = `trial rollback: frame time p90 ${window.p90.toFixed(1)} ms${window.refreshMs ? ` on a ${window.refreshMs.toFixed(1)} ms cadence` : ""}${window.source ? ` (${window.source})` : ""}${window.synthetic ? " (synthetic samples)" : ""}`;
    this.recordTrial("rolled-back", detail);
    this.trial = null;
    this.trialLastAt = null;
    this.cooldownUntil = this.now() + this.policy.cooldownMs;
    this.overSince = null;
    this.underSince = null;
    this.changed(before, detail);
  }

  private cancelTrial(detail: string) {
    if (!this.trial) return;
    this.automaticTier = this.trial.from;
    this.recordTrial("cancelled", detail);
    this.trial = null;
    this.trialLastAt = null;
  }

  private recordTrial(outcome: TrialOutcome["outcome"], detail: string) {
    const trial = this.trial!;
    this.trialOutcomes.push({ at: this.now(), from: trial.from, to: trial.to, outcome, evidenceMs: Math.round(trial.evidenceMs), detail });
    if (this.trialOutcomes.length > 20) this.trialOutcomes.shift();
  }

  /** Forget sustain timers (renderer reset the sampler: resize, visibility, context loss, ...). */
  interrupt() {
    this.overSince = null;
    this.underSince = null;
    // A running trial pauses: the time until the next window is not evidence.
    this.trialLastAt = null;
    this.lastObservedAt = null;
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
    this.changed(before, `sustained frame time p90 ${window.p90.toFixed(1)} ms${window.refreshMs ? ` on a ${window.refreshMs.toFixed(1)} ms cadence` : ""}${window.source ? ` (${window.source})` : ""}${window.synthetic ? " (synthetic samples)" : ""}`);
  }

  private upgrade(current: QualityTier, window: FrameWindow, headroom: string) {
    const before = this.getSnapshot();
    let trial = false;
    if (current === "lite" && this.liteScale < QUALITY_PROFILES.lite.renderScale) {
      this.liteScale = Math.min(QUALITY_PROFILES.lite.renderScale, Math.round((this.liteScale + this.policy.liteScaleStep) * 100) / 100);
    } else {
      const to = higherTier(current)!;
      this.automaticTier = to;
      this.trial = { from: current, to, startedAt: this.now(), evidenceMs: 0 };
      this.trialLastAt = window.at;
      trial = true;
    }
    this.cooldownUntil = this.now() + this.policy.cooldownMs;
    this.overSince = null;
    this.underSince = null;
    this.changed(before, `sustained ${headroom}${window.source ? ` (${window.source})` : ""}${window.synthetic ? " (synthetic samples)" : ""}${trial ? "; trial started" : ""}`);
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
      trial: this.trial ? { ...this.trial } : null,
      trialOutcomes: this.trialOutcomes.slice(),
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
