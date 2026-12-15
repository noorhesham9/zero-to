// Phase 02.6 — Gates A and B: refresh-aware automatic recovery, bounded upgrade trials with
// rollback, and sampling of actively animated demand-rendered scenes.
// Deterministic policy tests: cadences represent 30–144 Hz displays. They verify the policy, not the
// physical performance of any device (real refresh rates are tested separately in the browser).
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_POLICY, QualityController } from "../../src/experience/quality/controller";
import { FrameSampler, type FrameWindow } from "../../src/experience/quality/sampler";
import { QUALITY_PROFILES } from "../../src/experience/quality/profiles";
import { probeDisplayCadence, type CadenceProbeResult } from "../../src/experience/quality/cadenceProbe";
import { DemandStream } from "../../src/experience/rendering/demandStream";

let clock = 0;
const now = () => clock;
const REFRESH = [60, 75, 90, 120, 144] as const;

interface WindowOptions {
  refreshMs?: number | null;
  cpuP90?: number | null;
  valid?: boolean;
}
/** A window from a display at `hz` where every frame is presented on the refresh (healthy). */
const cadenceWindow = (frameMs: number, options: WindowOptions = {}): FrameWindow => ({
  valid: options.valid ?? true,
  samples: Math.round(2000 / frameMs),
  p50: frameMs,
  p90: frameMs * 1.04,
  mean: frameMs,
  at: clock,
  synthetic: true,
  refreshMs: options.refreshMs === undefined ? frameMs : options.refreshMs,
  cpuP90: options.cpuP90 === undefined ? 2 : options.cpuP90,
  source: "continuous",
});
function feed(controller: QualityController, frameMs: number, ms: number, options: WindowOptions = {}) {
  for (let elapsed = 0; elapsed < ms; elapsed += 500) {
    clock += 500;
    controller.observe(cadenceWindow(frameMs, options));
  }
}
const tier = (controller: QualityController) => controller.getSnapshot().effectiveTier;

afterEach(() => {
  clock = 0;
});

describe("Gate A — the Phase 02.5 absolute upgrade rule cannot recover on common displays", () => {
  it("reproduces the defect: with no cadence information, healthy 60/75/90 Hz frames never satisfy p90 < 10.9 ms", () => {
    const threshold = QUALITY_PROFILES.high.frameBudgetMs * DEFAULT_POLICY.upgradeFactor;
    expect(threshold).toBeCloseTo(10.91, 2);
    for (const hz of [60, 75, 90]) {
      const controller = new QualityController({ tier: "balanced" }, now);
      feed(controller, 1000 / hz, 60_000, { refreshMs: null, cpuP90: null });
      expect(tier(controller), `${hz} Hz`).toBe("balanced");
    }
  });
});

describe("Gate A — refresh-aware recovery with bounded trials", () => {
  for (const hz of REFRESH) {
    it(`${hz} Hz: frames on the display cadence with CPU headroom recover Balanced → High → Ultra through confirmed trials`, () => {
      const frame = 1000 / hz;
      const controller = new QualityController({ tier: "balanced" }, now);
      feed(controller, frame, DEFAULT_POLICY.upgradeSustainMs + 500);
      expect(tier(controller)).toBe("high");
      expect(controller.getSnapshot().trial?.to).toBe("high");
      feed(controller, frame, DEFAULT_POLICY.trialMs + 500);
      expect(controller.getSnapshot().trial).toBeNull();
      expect(controller.getSnapshot().trialOutcomes.at(-1)).toMatchObject({ to: "high", outcome: "confirmed" });
      feed(controller, frame, DEFAULT_POLICY.upgradeSustainMs + 500);
      expect(tier(controller)).toBe("ultra");
      feed(controller, frame, DEFAULT_POLICY.trialMs + 500);
      expect(controller.getSnapshot().trialOutcomes.map((trial) => `${trial.to}:${trial.outcome}`)).toEqual(["high:confirmed", "ultra:confirmed"]);
      expect(controller.getSnapshot().history.map((change) => `${change.from}→${change.to}`)).toEqual(["balanced→high", "high→ultra"]);
      // Upgrades are cautious: never faster than the sustain window.
      const history = controller.getSnapshot().history;
      expect(history[1].at - history[0].at).toBeGreaterThanOrEqual(DEFAULT_POLICY.upgradeSustainMs);
    });
  }

  it("30 Hz: the display cannot meet High's 18.2 ms budget, so Balanced is kept without any trial", () => {
    const controller = new QualityController({ tier: "balanced" }, now);
    feed(controller, 1000 / 30, 60_000);
    expect(tier(controller)).toBe("balanced");
    expect(controller.getSnapshot().trialOutcomes).toEqual([]);
    // Recovery from Lite to Balanced is still possible: 33.3 ms meets Balanced's 33.3 ms budget.
    const lite = new QualityController({ tier: "lite" }, now);
    feed(lite, 1000 / 30, DEFAULT_POLICY.upgradeSustainMs + 500);
    expect(tier(lite)).toBe("balanced");
  });

  it("a cadence estimate biased high by load neither relaxes the downgrade budget nor starts a trial", () => {
    const controller = new QualityController({ tier: "balanced" }, now);
    feed(controller, 40, 3000, { refreshMs: 40, cpuP90: 0.3 }); // really a slow GPU on a 60 Hz display
    expect(tier(controller)).toBe("lite");
    const high = new QualityController({ tier: "balanced" }, now);
    feed(high, 33, 60_000, { refreshMs: 33, cpuP90: 0.3 });
    expect(high.getSnapshot().trialOutcomes).toEqual([]);
  });

  it("does not recover without CPU headroom (render submission p90 above half the refresh interval)", () => {
    const controller = new QualityController({ tier: "balanced" }, now);
    feed(controller, 1000 / 60, 40_000, { cpuP90: 12 });
    expect(tier(controller)).toBe("balanced");
  });

  it("does not recover while frames miss the display cadence", () => {
    const controller = new QualityController({ tier: "balanced" }, now);
    feed(controller, 1000 / 30, 40_000, { refreshMs: 1000 / 60 }); // every frame takes two refreshes
    expect(tier(controller)).toBe("balanced");
  });

  it("rolls a failed trial back immediately (inside the cooldown), backs off, then locks the tier", () => {
    const controller = new QualityController({ tier: "high" }, now);
    const refresh = 1000 / 60;
    feed(controller, refresh, DEFAULT_POLICY.upgradeSustainMs + 500);
    expect(tier(controller)).toBe("ultra");
    const upgradeAt = clock;
    // Ultra misses frames: 33 ms on a 60 Hz display.
    feed(controller, 33.3, 1500, { refreshMs: refresh });
    expect(tier(controller)).toBe("high");
    expect(clock - upgradeAt).toBeLessThan(DEFAULT_POLICY.cooldownMs); // rollback is not delayed by the cooldown
    expect(controller.getSnapshot().trialOutcomes.at(-1)).toMatchObject({ to: "ultra", outcome: "rolled-back" });
    expect(controller.getSnapshot().history.at(-1)?.cause).toMatch(/trial rollback/);
    // Back-off: the next attempt needs twice the sustain window.
    feed(controller, refresh, DEFAULT_POLICY.cooldownMs + DEFAULT_POLICY.upgradeSustainMs + 500);
    expect(tier(controller)).toBe("high");
    feed(controller, refresh, DEFAULT_POLICY.upgradeSustainMs + 500);
    expect(tier(controller)).toBe("ultra");
    feed(controller, 33.3, 1500, { refreshMs: refresh });
    expect(tier(controller)).toBe("high");
    expect(controller.getSnapshot().lockedTiers).toContain("ultra");
    feed(controller, refresh, 120_000);
    expect(tier(controller)).toBe("high"); // oscillation guard holds
    expect(controller.getSnapshot().history.map((change) => change.to)).toEqual(["ultra", "high", "ultra", "high"]);
  });

  it("a short spike never downgrades and never rolls back a trial", () => {
    const controller = new QualityController({ tier: "high" }, now);
    const refresh = 1000 / 75;
    feed(controller, refresh, 3000);
    feed(controller, 40, 500, { refreshMs: refresh });
    feed(controller, refresh, 3000);
    expect(tier(controller)).toBe("high");
    feed(controller, refresh, DEFAULT_POLICY.upgradeSustainMs);
    expect(tier(controller)).toBe("ultra");
    feed(controller, 40, 500, { refreshMs: refresh });
    feed(controller, refresh, DEFAULT_POLICY.trialMs + 500);
    expect(controller.getSnapshot().trialOutcomes.at(-1)).toMatchObject({ to: "ultra", outcome: "confirmed" });
  });

  it("an extremely slow device still steps down to adaptive Lite and never trials upward", () => {
    const controller = new QualityController({ tier: "high" }, now);
    feed(controller, 250, 40_000, { refreshMs: 1000 / 60, cpuP90: 200 });
    expect(tier(controller)).toBe("lite");
    expect(controller.getSnapshot().renderScale).toBe(QUALITY_PROFILES.lite.minRenderScale);
    expect(controller.getSnapshot().trialOutcomes).toEqual([]);
  });

  it("manual preference ends a running trial and is never changed automatically", () => {
    const controller = new QualityController({ tier: "high" }, now);
    feed(controller, 1000 / 60, DEFAULT_POLICY.upgradeSustainMs + 500);
    expect(controller.getSnapshot().trial).not.toBeNull();
    controller.setPreference("balanced");
    expect(controller.getSnapshot().trial).toBeNull();
    feed(controller, 1000 / 60, 30_000);
    feed(controller, 60, 10_000, { refreshMs: 1000 / 60 });
    expect(tier(controller)).toBe("balanced");
    expect(controller.getSnapshot().trialOutcomes.at(-1)).toMatchObject({ outcome: "cancelled" });
  });

  it("caps still apply: a software renderer never trials above Balanced, Save-Data never above Lite", () => {
    const software = new QualityController({ tier: "balanced" }, now);
    software.setSignals({ softwareRenderer: true });
    feed(software, 1000 / 60, 60_000);
    expect(tier(software)).toBe("balanced");
    const saver = new QualityController({ tier: "high" }, now);
    saver.setSignals({ saveData: true });
    feed(saver, 1000 / 144, 60_000);
    expect(tier(saver)).toBe("lite");
  });

  it("an interruption (hidden tab, context loss, resize) pauses the trial instead of judging it", () => {
    const controller = new QualityController({ tier: "high" }, now);
    feed(controller, 1000 / 60, DEFAULT_POLICY.upgradeSustainMs + 500);
    expect(controller.getSnapshot().trial).not.toBeNull();
    controller.interrupt();
    clock += 60_000; // hidden for a minute: no windows
    expect(controller.getSnapshot().trial).not.toBeNull();
    feed(controller, 1000 / 60, 1000, { valid: false });
    expect(controller.getSnapshot().trial).not.toBeNull(); // invalid windows do not count as evidence
    feed(controller, 1000 / 60, DEFAULT_POLICY.trialMs + 500);
    expect(controller.getSnapshot().trialOutcomes.at(-1)).toMatchObject({ to: "ultra", outcome: "confirmed" });
  });
});

describe("Window gaps are measured in sample time", () => {
  it("an idle hole in the samples restarts the sustain period; late delivery without a hole does not", () => {
    const controller = new QualityController({ tier: "high" }, now);
    feed(controller, 40, 1500, { refreshMs: 16.7 });
    clock += 30_000; // idle demand renderer
    controller.observe(cadenceWindow(40));
    expect(tier(controller)).toBe("high");
    const late = new QualityController({ tier: "high" }, now);
    const start = clock;
    for (let index = 0; index < 8; index += 1) {
      clock += index % 4 === 3 ? 4000 : 0; // delivered in bursts…
      late.observe({ ...cadenceWindow(40), at: start + index * 500 }); // …but the samples are contiguous
    }
    expect(late.getSnapshot().history[0]).toMatchObject({ from: "high", to: "balanced" });
  });
});

describe("Gate A — display cadence estimate", () => {
  it("is seeded by the bounded probe and only lowered by sustained observed cadence", () => {
    const sampler = new FrameSampler();
    expect(sampler.cadenceMs).toBeNull();
    sampler.seedCadence(1000 / 75);
    expect(sampler.cadenceMs).toBeCloseTo(13.33, 1);
    let t = 0;
    for (let i = 0; i < 600; i += 1) sampler.frame((t += 1000 / 144));
    expect(sampler.cadenceMs).toBeCloseTo(6.94, 1); // a faster sustained cadence lowers the estimate
    for (let i = 0; i < 200; i += 1) sampler.frame((t += 50));
    expect(sampler.cadenceMs).toBeCloseTo(6.94, 1); // slow frames never raise it
    expect(sampler.lastWindow?.refreshMs).toBeCloseTo(6.94, 1);
  });

  it("clamps implausible probe values and ignores them when invalid", () => {
    const sampler = new FrameSampler();
    sampler.seedCadence(Number.NaN);
    expect(sampler.cadenceMs).toBeNull();
    sampler.seedCadence(500);
    expect(sampler.cadenceMs).toBeCloseTo(1000 / 24, 1);
  });

  it("records the CPU-side render cost of each sampled frame", () => {
    const sampler = new FrameSampler({ warmupFrames: 0 });
    let t = 0;
    for (let i = 0; i < 150; i += 1) sampler.frame((t += 16.7), { cpuMs: i % 10 === 0 ? 9 : 1.5 });
    expect(sampler.lastWindow?.cpuP90).toBeGreaterThanOrEqual(1.5);
    expect(sampler.lastWindow?.cpuP90).toBeLessThanOrEqual(9);
  });
});

describe("Gate B — active demand rendering", () => {
  it("samples consecutive frames of an active demand stream and labels the source", () => {
    const sampler = new FrameSampler({ warmupFrames: 0 });
    let t = 0;
    for (let i = 0; i < 150; i += 1) sampler.frame((t += 16.7), { source: "active-demand" });
    expect(sampler.lastWindow).toMatchObject({ valid: true, source: "active-demand" });
    expect(sampler.stats.acceptedBySource["active-demand"]).toBeGreaterThan(100);
  });

  it("sparse invalidations never produce samples: the idle time between them is not a frame time", () => {
    const sampler = new FrameSampler({ warmupFrames: 0 });
    let t = 0;
    for (let i = 0; i < 40; i += 1) {
      t += 300;
      sampler.pause("demand-idle");
      sampler.frame(t, { source: "active-demand" });
    }
    expect(sampler.stats.accepted).toBe(0);
    expect(sampler.lastWindow).toBeNull();
  });

  it("a pause keeps the earlier valid intervals and the warm-up is not repeated", () => {
    const sampler = new FrameSampler({ warmupFrames: 3 });
    let t = 0;
    for (let i = 0; i < 50; i += 1) sampler.frame((t += 16.7), { source: "active-demand" });
    const accepted = sampler.stats.accepted;
    sampler.pause("demand-idle");
    t += 400;
    sampler.frame(t, { source: "active-demand" });
    sampler.frame((t += 16.7), { source: "active-demand" });
    expect(sampler.stats.accepted).toBe(accepted + 1);
  });

  it("a slow GPU under active demand motion is measured and downgrades like continuous rendering", () => {
    const sampler = new FrameSampler({ warmupFrames: 0 });
    sampler.seedCadence(1000 / 60);
    const controller = new QualityController({ tier: "high" }, now);
    sampler.onWindow((window) => controller.observe(window));
    for (let i = 0; i < 120; i += 1) {
      clock += 45;
      sampler.frame(clock, { source: "active-demand" });
    }
    expect(tier(controller)).toBe("balanced");
    expect(controller.getSnapshot().history[0].cause).toMatch(/active-demand/);
  });
});

describe("Gate B — demand stream detection (consecutive motion-clock ticks)", () => {
  it("invalidations on consecutive ticks are sustained (several in one tick keep the state); sparse ones are not", () => {
    const stream = new DemandStream();
    const seen = [0, 1, 1, 2, 5, 6, 9].map((tick) => stream.note(tick));
    expect(seen).toEqual([false, true, true, true, false, true, false]);
  });

  it("every third tick (a deliberately sparse update) is never sustained", () => {
    const stream = new DemandStream();
    const seen = Array.from({ length: 30 }, (_, index) => stream.note(index * 3));
    expect(seen.every((value) => !value)).toBe(true);
  });

  it("without a motion clock nothing is sustained, and the next tick starts a new stream", () => {
    const stream = new DemandStream();
    expect(stream.note(4)).toBe(false);
    expect(stream.note(undefined)).toBe(false);
    expect(stream.note(5)).toBe(false); // the stream was broken
    expect(stream.note(6)).toBe(true);
    stream.reset();
    expect(stream.note(7)).toBe(false);
  });
});

describe("Gate A — bounded display cadence probe", () => {
  /** A rAF stand-in: run(intervals) delivers one callback per interval. */
  const fakeRaf = () => {
    let next: ((time: number) => void) | null = null;
    let time = 0;
    let requested = 0;
    return {
      raf: ((callback: (time: number) => void) => {
        next = callback;
        return (requested += 1);
      }) as (callback: (time: number) => void) => number,
      caf: () => {
        next = null;
      },
      run(intervals: number[]) {
        for (const interval of intervals) {
          const callback = next;
          if (!callback) return;
          next = null;
          time += interval;
          callback(time);
        }
      },
      pending: () => next !== null,
      requested: () => requested,
    };
  };

  it("estimates the refresh interval although a third of the frames are late, then stops by itself", () => {
    const clockStub = fakeRaf();
    const results: CadenceProbeResult[] = [];
    probeDisplayCadence((value) => results.push(value), 48, clockStub.raf, clockStub.caf);
    clockStub.run(Array.from({ length: 200 }, (_, index) => (index % 3 === 0 ? 40 : 13.33)));
    expect(results).toHaveLength(1);
    expect(results[0].refreshMs).toBeCloseTo(13.33, 1);
    expect(results[0].hz).toBe(75);
    expect(clockStub.pending()).toBe(false);
  });

  it("gives up after a bounded number of callbacks when no interval is usable, and can be cancelled", () => {
    const stalled = fakeRaf();
    const results: unknown[] = [];
    probeDisplayCadence((value) => results.push(value), 10, stalled.raf, stalled.caf);
    stalled.run(Array.from({ length: 500 }, () => 400)); // every interval longer than 100 ms
    expect(stalled.pending()).toBe(false);
    expect(stalled.requested()).toBeLessThanOrEqual(42);
    expect(results).toEqual([]);
    const cancelled = fakeRaf();
    const cancel = probeDisplayCadence((value) => results.push(value), 10, cancelled.raf, cancelled.caf);
    cancel();
    expect(cancelled.pending()).toBe(false);
  });
});

describe("Gate B — a sleeping motion clock is not motion (Phase 02.6)", () => {
  it("one tick step after a pause is sparse; really slow motion still becomes a stream", () => {
    const stream = new DemandStream();
    stream.note(30, 1462); // last update before GSAP's clock went to sleep
    expect(stream.note(31, 2744)).toBe(false); // the next update woke it 1.3 s later
    expect(stream.note(91, 3804)).toBe(false);
    const slow = new DemandStream();
    expect([0, 1, 2, 3].map((tick) => slow.note(tick, tick * 1100))).toEqual([false, false, true, true]);
    const fast = new DemandStream();
    expect([0, 1, 2].map((tick) => fast.note(tick, tick * 17))).toEqual([false, true, true]);
  });
});

describe("extremely slow active rendering (Phase 02.6)", () => {
  /** Sampler and controller wired like the renderer, on one clock. */
  function engine() {
    clock = 10_000;
    const sampler = new FrameSampler();
    const controller = new QualityController({ tier: "high" }, now);
    controller.setSignals({ saveData: false, softwareRenderer: false, reducedMotion: false });
    sampler.onWindow((window) => controller.observe(window));
    const frames = (ms: number, count: number, source: "continuous" | "active-demand" = "continuous") => {
      for (let index = 0; index < count; index += 1) {
        clock += ms;
        sampler.frame(clock, { source });
      }
    };
    sampler.frame(clock);
    return { sampler, controller, frames };
  }

  for (const ms of [450, 950, 1050, 2000, 5000]) {
    it(`frames of ${ms} ms lower the tier within a few frames (continuous and demand motion)`, () => {
      for (const source of ["continuous", "active-demand"] as const) {
        const { controller, frames } = engine();
        const before = tier(controller);
        frames(ms, Math.ceil(5000 / ms) + 4, source);
        expect(tier(controller)).not.toBe(before);
        expect(controller.getSnapshot().history.at(-1)?.cause).toContain("sustained frame time");
      }
    });
  }

  it("frames that alternate around one second are measured too", () => {
    const { controller, frames } = engine();
    for (let index = 0; index < 8; index += 1) frames(index % 2 ? 1150 : 900, 1);
    expect(controller.getSnapshot().history).not.toEqual([]);
  });

  it("cooldown still separates two downgrades, and recovery stays refresh-aware", () => {
    const { sampler, controller, frames } = engine();
    sampler.seedCadence(1000 / 60);
    frames(1100, 16);
    const history = controller.getSnapshot().history;
    expect(history.length).toBeGreaterThanOrEqual(2);
    for (let index = 1; index < history.length; index += 1) expect(history[index].at - history[index - 1].at).toBeGreaterThanOrEqual(DEFAULT_POLICY.cooldownMs);
    const slowest = tier(controller);
    frames(1000 / 60, 60 * 60); // the load is gone: a minute of healthy frames
    expect(["ultra", "high", "balanced", "lite"].indexOf(tier(controller))).toBeLessThan(["ultra", "high", "balanced", "lite"].indexOf(slowest));
  });

  it("interruptions are never slow frames: one stall, sleep, sparse demand frames, resets", () => {
    const { sampler, controller, frames } = engine();
    const idle = () => expect(controller.getSnapshot().history).toEqual([]);
    for (let index = 0; index < 6; index += 1) {
      frames(1000 / 60, 120);
      frames(index % 2 ? 3000 : 9000, 1); // single stall or short suspension between healthy frames
    }
    idle();
    frames(60_000, 8); // longer than any frame: sleep, debugger
    idle();
    for (let index = 0; index < 20; index += 1) {
      clock += 1200;
      sampler.pause("demand-idle"); // sparse or idle demand rendering
    }
    idle();
    for (let index = 0; index < 8; index += 1) {
      frames(1200, 3);
      sampler.reset(index % 2 ? "visibility" : "context-lost");
    }
    idle();
    expect(sampler.stats.slowRunFrames).toBe(0);
  });
});
