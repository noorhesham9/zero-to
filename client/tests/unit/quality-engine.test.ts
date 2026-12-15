import { afterEach, describe, expect, it, vi } from "vitest";
import { QualityController, DEFAULT_POLICY } from "../../src/experience/quality/controller";
import { FrameSampler, type FrameWindow } from "../../src/experience/quality/sampler";
import { QUALITY_PROFILES, QUALITY_TIERS, effectivePixelRatio } from "../../src/experience/quality/profiles";
import { initialTier, isSoftwareRendererString, type QualitySignals } from "../../src/experience/quality/signals";
import { PREFERENCE_KEY, readPreference, writePreference } from "../../src/experience/quality/preferences";

let clock = 0;
const now = () => clock;
const window = (p90: number, valid = true): FrameWindow => ({ valid, samples: valid ? 60 : 3, p50: p90 * 0.9, p90, mean: p90 * 0.9, at: clock, synthetic: true });
/** Feed `ms` of windows (every 500 ms) with the given p90. */
function feed(controller: QualityController, p90: number, ms: number) {
  for (let elapsed = 0; elapsed < ms; elapsed += 500) {
    clock += 500;
    controller.observe(window(p90));
  }
}

describe("Quality profiles", () => {
  it("defines the four locked tiers with render scales inside the specification ranges", () => {
    expect(QUALITY_TIERS).toEqual(["ultra", "high", "balanced", "lite"]);
    expect(QUALITY_PROFILES.ultra.renderScale).toBe(1);
    expect(QUALITY_PROFILES.high.renderScale).toBeGreaterThanOrEqual(0.75);
    expect(QUALITY_PROFILES.high.renderScale).toBeLessThanOrEqual(1);
    expect(QUALITY_PROFILES.balanced.renderScale).toBeGreaterThanOrEqual(0.5);
    expect(QUALITY_PROFILES.balanced.renderScale).toBeLessThanOrEqual(0.75);
    expect(QUALITY_PROFILES.lite.minRenderScale).toBeLessThan(QUALITY_PROFILES.lite.renderScale); // adaptive
  });

  it("computes the drawing-buffer pixel ratio from the device ratio, the cap and the scale", () => {
    expect(effectivePixelRatio(QUALITY_PROFILES.ultra, 2)).toBe(2);
    expect(effectivePixelRatio(QUALITY_PROFILES.high, 2)).toBe(1.7);
    expect(effectivePixelRatio(QUALITY_PROFILES.balanced, 3)).toBe(0.975);
    expect(effectivePixelRatio(QUALITY_PROFILES.lite, 1, 0.35)).toBe(0.35);
    expect(effectivePixelRatio(QUALITY_PROFILES.lite, 1, 0.1)).toBe(0.35); // never below the minimum
  });
});

describe("Quality controller", () => {
  afterEach(() => {
    clock = 0;
  });

  it("downgrades only after a SUSTAINED over-budget period, then observes the cooldown", () => {
    const controller = new QualityController({ tier: "high" }, now);
    feed(controller, 40, 1500);
    expect(controller.getSnapshot().effectiveTier).toBe("high");
    feed(controller, 40, 1000);
    expect(controller.getSnapshot().effectiveTier).toBe("balanced");
    const changeAt = clock;
    feed(controller, 80, DEFAULT_POLICY.cooldownMs - 500);
    expect(controller.getSnapshot().effectiveTier).toBe("balanced"); // still in cooldown
    expect(clock - changeAt).toBeLessThan(DEFAULT_POLICY.cooldownMs);
    feed(controller, 80, 2500);
    expect(controller.getSnapshot().effectiveTier).toBe("lite");
    expect(controller.getSnapshot().history.map((change) => change.to)).toEqual(["balanced", "lite"]);
  });

  it("ignores invalid windows (idle, demand rendering, warm-up): they restart the sustain timer", () => {
    const controller = new QualityController({ tier: "high" }, now);
    for (let index = 0; index < 20; index += 1) {
      clock += 500;
      controller.observe(window(40, index % 3 !== 2));
    }
    expect(controller.getSnapshot().effectiveTier).toBe("high");
    clock += 60_000;
    expect(controller.getSnapshot().effectiveTier).toBe("high"); // no windows at all: nothing changes
  });

  it("recovers cautiously with hysteresis and locks a tier after repeated oscillation", () => {
    const controller = new QualityController({ tier: "high" }, now);
    feed(controller, 40, 2500); // → balanced
    expect(controller.getSnapshot().effectiveTier).toBe("balanced");
    feed(controller, 15, 6000); // 15 ms is fine for balanced but NOT below high's upgrade threshold (18.2 × 0.6)
    expect(controller.getSnapshot().effectiveTier).toBe("balanced");
    feed(controller, 8, 15_000); // needs 8 s × 2 (one earlier downgrade from high)
    expect(controller.getSnapshot().effectiveTier).toBe("balanced");
    feed(controller, 8, 2000);
    expect(controller.getSnapshot().effectiveTier).toBe("high");
    // Phase 02.6: the upgrade to High is now a bounded trial and a failed trial rolls back after
    // trialRollbackSustainMs without waiting for the cooldown, so 2 s of 40 ms frames suffice (the
    // Phase 02.5 version fed 6.5 s; the rest of that time would now be measured against Balanced's
    // own budget). The assertions are unchanged.
    feed(controller, 40, 2000); // second downgrade from high (a trial rollback) → locked
    expect(controller.getSnapshot()).toMatchObject({ effectiveTier: "balanced", lockedTiers: ["high"] });
    feed(controller, 5, 120_000);
    expect(controller.getSnapshot().effectiveTier).toBe("balanced");
    const changes = controller.getSnapshot().history.length;
    expect(changes).toBe(3); // no oscillation
  });

  it("lowers the adaptive Lite render scale before giving up, and restores it first on recovery", () => {
    const controller = new QualityController({ tier: "lite" }, now);
    feed(controller, 60, 2500);
    expect(controller.getSnapshot()).toMatchObject({ effectiveTier: "lite", renderScale: 0.35 });
    feed(controller, 60, 10_000);
    expect(controller.getSnapshot().renderScale).toBe(0.35); // floor
    feed(controller, 5, 9000);
    expect(controller.getSnapshot()).toMatchObject({ effectiveTier: "lite", renderScale: 0.5 });
  });

  it("applies a manual preference exactly and makes no automatic change in manual mode", () => {
    const controller = new QualityController({ tier: "high" }, now);
    controller.setPreference("ultra");
    controller.setSignals({ saveData: true, softwareRenderer: true });
    feed(controller, 90, 20_000);
    expect(controller.getSnapshot()).toMatchObject({ effectiveTier: "ultra", mode: "manual", renderScale: 1 });
    controller.setPreference("auto");
    expect(controller.getSnapshot().effectiveTier).toBe("lite"); // Save-Data cap applies to auto only
  });

  it("caps automatic quality for Save-Data and a software renderer, and records why", () => {
    const controller = new QualityController({ tier: "high" }, now);
    controller.setSignals({ softwareRenderer: true });
    expect(controller.getSnapshot().effectiveTier).toBe("balanced");
    expect(controller.getSnapshot().reasons.join()).toMatch(/software renderer/);
    feed(controller, 4, 60_000);
    expect(controller.getSnapshot().effectiveTier).toBe("balanced"); // never upgraded past the cap
    controller.setSignals({ saveData: true });
    expect(controller.getSnapshot()).toMatchObject({ effectiveTier: "lite", dataSaver: true });
  });

  it("keeps the tier under reduced motion (only continuous rendering stops)", () => {
    const controller = new QualityController({ tier: "high" }, now);
    controller.setSignals({ reducedMotion: true });
    expect(controller.getSnapshot()).toMatchObject({ effectiveTier: "high", reducedMotion: true });
  });

  it("notifies subscribers only on real changes", () => {
    const controller = new QualityController({ tier: "high" }, now);
    const listener = vi.fn();
    controller.subscribe(listener);
    controller.setSignals({ saveData: false });
    feed(controller, 10, 2000);
    expect(listener).not.toHaveBeenCalled();
    controller.setPreference("balanced");
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("Frame sampler", () => {
  it("judges very slow devices too: validity is time coverage, not a frame count", () => {
    const sampler = new FrameSampler(); // defaults: 2 s window, ≥ 60 % covered, ≥ 5 intervals
    let t = 0;
    for (let index = 0; index < 30; index += 1) sampler.frame((t += 300)); // ≈ 3 fps
    expect(sampler.stats.discardedGaps).toBe(0);
    expect(sampler.lastWindow).toMatchObject({ valid: true, p90: 300 });
    const fast = new FrameSampler();
    let u = 0;
    for (let index = 0; index < 30; index += 1) fast.frame((u += 16)); // 0.3 s of samples only
    expect(fast.lastWindow?.valid ?? false).toBe(false);
  });

  it("discards warm-up frames and gaps, and emits valid windows only with enough samples", () => {
    const sampler = new FrameSampler({ warmupFrames: 5, minSamples: 20, minCoverage: 0.1, emitEveryMs: 500 });
    const windows: FrameWindow[] = [];
    sampler.onWindow((value) => windows.push(value));
    let t = 0;
    for (let index = 0; index < 40; index += 1) sampler.frame((t += 16));
    expect(sampler.stats.discardedWarmup).toBe(5);
    sampler.frame((t += 1500)); // gap: the loop was not continuous
    expect(sampler.stats.discardedGaps).toBe(1);
    for (let index = 0; index < 10; index += 1) sampler.frame((t += 16));
    const last = windows.at(-1)!;
    expect(windows.some((value) => value.valid)).toBe(true);
    expect(last.p90).toBeCloseTo(16);
    sampler.reset("visibility");
    expect(sampler.stats.resets.visibility).toBe(1);
    expect(sampler.lastWindow).toBeNull();
  });

  it("measures the 90th percentile of slow frames", () => {
    const sampler = new FrameSampler({ warmupFrames: 0, minSamples: 10, minCoverage: 0.1, emitEveryMs: 100 });
    let t = 0;
    for (let index = 0; index < 60; index += 1) sampler.frame((t += index % 5 === 0 ? 50 : 16));
    expect(sampler.lastWindow?.p90).toBe(50);
    expect(sampler.lastWindow?.p50).toBe(16);
  });
});

describe("Signals and preferences", () => {
  const base: QualitySignals = { saveData: false, effectiveType: null, reducedMotion: false, hardwareConcurrency: 12, deviceMemoryGb: 8, devicePixelRatio: 1, coarsePointer: false, softwareRenderer: null };

  it("starts moderately and lowers the start only for explicit constraints", () => {
    expect(initialTier(base).tier).toBe("high");
    expect(initialTier({ ...base, coarsePointer: true }).tier).toBe("high"); // device type alone decides nothing
    expect(initialTier({ ...base, hardwareConcurrency: 4 }).tier).toBe("balanced");
    expect(initialTier({ ...base, effectiveType: "2g" }).tier).toBe("lite");
    expect(isSoftwareRendererString("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)")).toBe(true);
    expect(isSoftwareRendererString("ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 SUPER Direct3D11 vs_5_0 ps_5_0, D3D11)")).toBe(false);
  });

  it("persists valid preferences, recovers from invalid values and survives unavailable storage", () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    };
    vi.stubGlobal("window", { localStorage: storage });
    expect(readPreference()).toMatchObject({ preference: "auto", persistence: "default" });
    expect(writePreference("balanced")).toBe("stored");
    expect(readPreference()).toMatchObject({ preference: "balanced", persistence: "stored" });
    data.set(PREFERENCE_KEY, "insane");
    expect(readPreference()).toMatchObject({ preference: "auto", recoveredFromInvalid: true });
    expect(data.has(PREFERENCE_KEY)).toBe(false);
    expect(() => writePreference("max" as never)).toThrow(/Invalid quality preference/);
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new DOMException("blocked", "SecurityError");
      },
    });
    expect(readPreference()).toMatchObject({ preference: "auto", persistence: "memory-only" });
    expect(writePreference("lite")).toBe("memory-only");
    vi.unstubAllGlobals();
  });
});
