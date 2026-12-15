import { describe, expect, it, vi } from "vitest";
import { gsap } from "gsap";
import { MotionScope, motionRegistry } from "../../src/experience/motion/MotionScope";
import { ProgressValue } from "../../src/experience/motion/progress";
import { MotionOwnership, MOTION_PRIORITY } from "../../src/experience/motion/ownership";
import { MotionEvents } from "../../src/experience/motion/events";
import { MotionScheduler } from "../../src/experience/motion/scheduler";
import { createTechnicalTransitionDriver } from "../../src/experience/motion/transitionDriver";
import { compositionPose, screenRadiusForWorldRadius, screenToWorld, worldRadiusForScreenRadius, worldToScreen } from "../../src/experience/composition/compositionMath";
import { attachHybridComposition } from "../../src/experience/composition/hybridComposition";
import { SceneDirector, type SceneTransitionDriver, type TransitionContext } from "../../src/experience/scenes/SceneDirector";
import { SceneRegistry } from "../../src/experience/scenes/SceneRegistry";
import { ResourceLedger, SharedResourceRegistry } from "../../src/experience/resources/ResourceScope";

// GSAP runs for real here (Node). Timelines are positioned with seek(), which renders the state
// synchronously, so no test waits on wall-clock time.

const scheduler = () => {
  const invalidate = vi.fn();
  const instance = new MotionScheduler({ add: () => {}, remove: () => {} }, () => ({ invalidate, isAvailable: () => true, director: {} as never }));
  return { instance, invalidate };
};

describe("GSAP motion scope", () => {
  it("drives one progress deterministically; seek renders 0/.25/.5/.75/1 and back", () => {
    const { instance, invalidate } = scheduler();
    const scope = new MotionScope("test:seek", { scheduler: instance, events: new MotionEvents() });
    const progress = new ProgressValue();
    const handle = scope.drive(progress, { from: 0, to: 1, duration: 2, paused: true, renders3D: true, retain: true })!;
    const values = [0.25, 0.5, 0.75, 1, 0.5, 0].map((value) => {
      handle.seek(value);
      return progress.value;
    });
    expect(values).toEqual([0.25, 0.5, 0.75, 1, 0.5, 0]);
    expect(invalidate).toHaveBeenCalled();
    // Without `retain`, a completed timeline releases itself (long-lived scopes never accumulate).
    const once = scope.drive(new ProgressValue(), { duration: 1, paused: true })!;
    const owned = scope.timelineCount;
    once.seek(1);
    expect(once.killed).toBe(true);
    expect(scope.timelineCount).toBe(owned - 1);
    scope.dispose();
  });

  it("completes, kills and counts owned timelines; dispose leaves none", async () => {
    const before = motionRegistry.liveTimelines();
    const events = new MotionEvents();
    const scope = new MotionScope("test:lifecycle", { scheduler: scheduler().instance, events });
    const a = scope.drive(new ProgressValue(), { duration: 1, paused: true })!;
    const b = scope.drive(new ProgressValue(), { duration: 1, paused: true })!;
    expect(motionRegistry.liveTimelines()).toBe(before + 2);
    a.seek(1);
    await expect(a.done).resolves.toBe("completed");
    b.seek(0.4);
    b.kill();
    await expect(b.done).resolves.toBe("killed");
    expect(events.log.map((e) => e.type)).toContain("motion-interrupted");
    scope.dispose();
    expect(motionRegistry.liveTimelines()).toBe(before);
    expect(scope.drive(new ProgressValue(), { duration: 1 })).toBeNull();
  });

  it("late callbacks after dispose never write (guard)", () => {
    const scope = new MotionScope("test:guard", { scheduler: scheduler().instance, events: new MotionEvents() });
    const write = vi.fn();
    const late = scope.guard(write);
    late();
    scope.dispose();
    late();
    expect(write).toHaveBeenCalledTimes(1);
  });

  it("kill keeps the animated value where it is; dispose is final", () => {
    const scope = new MotionScope("test:kill", { scheduler: scheduler().instance, events: new MotionEvents() });
    const kept = new ProgressValue();
    const handle = scope.drive(kept, { from: 0, to: 1, duration: 1, paused: true })!;
    handle.seek(0.6);
    scope.kill();
    expect(kept.value).toBeCloseTo(0.6);
    expect(scope.timelineCount).toBe(0);
    scope.dispose({ revert: true });
    scope.dispose();
    expect(scope.disposed).toBe(true);
  });

  it("releases property claims with the scope", () => {
    const ownership = new MotionOwnership();
    const scope = new MotionScope("scene:test", { scheduler: scheduler().instance, ownership, events: new MotionEvents() });
    const camera = {};
    expect(scope.claim(camera, "position", MOTION_PRIORITY.SCROLL)).not.toBeNull();
    expect(ownership.size).toBe(1);
    scope.dispose();
    expect(ownership.size).toBe(0);
  });
});

describe("technical transition driver", () => {
  it("runs out to 0.5 and in to 1, and rejects when its signal aborts", async () => {
    const events = new MotionEvents();
    const scope = new MotionScope("test:transition", { scheduler: scheduler().instance, events });
    const progress = new ProgressValue();
    const driver = createTechnicalTransitionDriver({ scope, progress, events, reducedMotion: () => true });
    const controller = new AbortController();
    const context = (phase: "out" | "in", signal = controller.signal): TransitionContext => ({ phase, fromId: "a", toId: "b", token: 2, signal });
    // reduced motion: zero-duration phases complete as soon as they are played
    await driver.run(context("out"));
    expect(scope.timelineCount).toBe(0); // released on completion
    expect(progress.value).toBe(0.5);
    const aborting = new AbortController();
    const pending = driver.run(context("in", aborting.signal));
    aborting.abort("superseded");
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(events.log.map((e) => e.type)).toEqual(expect.arrayContaining(["transition-started", "transition-committed", "transition-cancelled"]));
    scope.dispose();
  });
});

describe("Scene Director transitions", () => {
  const deferred = () => {
    let resolve = () => {};
    const promise = new Promise<void>((r) => (resolve = r));
    return { promise, resolve };
  };
  const flush = async () => {
    for (let i = 0; i < 6; i += 1) await new Promise((r) => setTimeout(r, 0));
  };
  const setup = () => {
    const registry = new SceneRegistry();
    for (const id of ["a", "b", "c"]) registry.register({ id, kind: "diagnostic", label: id, load: async () => ({ prepare: async () => ({ View: () => null }) }) });
    const ledger = new ResourceLedger();
    const director = new SceneDirector({ registry, ledger, shared: new SharedResourceRegistry(ledger) });
    const runs: TransitionContext[] = [];
    const gates = new Map<string, ReturnType<typeof deferred>>();
    const driver: SceneTransitionDriver = {
      run(context) {
        runs.push(context);
        const gate = deferred();
        gates.set(`${context.phase}:${context.token}`, gate);
        return new Promise((resolve, reject) => {
          context.signal.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")), { once: true });
          void gate.promise.then(resolve);
        });
      },
    };
    director.setTransitionDriver(driver);
    return { director, runs, gates };
  };

  it("prepares the destination, runs out, commits, then runs in", async () => {
    const { director, runs, gates } = setup();
    director.request("a");
    await flush(); // first scene: no transition (nothing to transition from)
    expect(runs).toHaveLength(0);
    director.request("b");
    await flush();
    expect(director.getSnapshot()).toMatchObject({ status: "transitioning", activeId: "a", transition: { phase: "out", fromId: "a", toId: "b" } });
    gates.get(`out:${runs[0].token}`)!.resolve();
    await flush();
    expect(director.getSnapshot()).toMatchObject({ status: "active", activeId: "b", transition: { phase: "in" } });
    gates.get(`in:${runs[1].token}`)!.resolve();
    await flush();
    expect(director.getSnapshot().transition).toBeNull();
  });

  it("a newer navigation cancels the obsolete transition, which never commits", async () => {
    const { director, runs, gates } = setup();
    director.request("a");
    await flush();
    director.request("b");
    await flush();
    director.request("c");
    await flush();
    expect(runs[0].signal.aborted).toBe(true);
    gates.get(`out:${runs[0].token}`)?.resolve();
    gates.get(`out:${runs[1].token}`)!.resolve();
    await flush();
    expect(director.getSnapshot().activeId).toBe("c");
    expect(runs.filter((r) => r.phase === "out").map((r) => r.toId)).toEqual(["b", "c"]);
  });

  it("a transition error falls back to a cut; context loss aborts the running phase", async () => {
    const registry = new SceneRegistry();
    for (const id of ["a", "b"]) registry.register({ id, kind: "diagnostic", label: id, load: async () => ({ prepare: async () => ({ View: () => null }) }) });
    const director = new SceneDirector({ registry });
    let lastSignal: AbortSignal | null = null;
    director.setTransitionDriver({
      run: (context) => {
        lastSignal = context.signal;
        return context.phase === "out" ? Promise.reject(new Error("driver bug")) : new Promise(() => {});
      },
    });
    director.request("a");
    await flush();
    director.request("b");
    await flush();
    expect(director.getSnapshot().activeId).toBe("b");
    director.suspend();
    expect((lastSignal as AbortSignal | null)?.aborted).toBe(true);
    expect(director.getSnapshot().transition).toBeNull();
  });
});

describe("hybrid composition geometry", () => {
  const camera = { fov: 40, distance: 8 };
  const viewport = { width: 1280, height: 720 };
  const layout = { from: { x: 100, y: 360 }, to: { x: 1100, y: 360 }, arc: 40, radius: 70, camera, viewport };

  it("projects screen ↔ world consistently and sizes the silhouette exactly", () => {
    const [x, y] = screenToWorld({ x: 900, y: 200 }, camera, viewport);
    const back = worldToScreen(x, y, camera, viewport);
    expect(back.x).toBeCloseTo(900, 6);
    expect(back.y).toBeCloseTo(200, 6);
    const r = worldRadiusForScreenRadius(70, camera, viewport);
    expect(screenRadiusForWorldRadius(r, camera, viewport)).toBeCloseTo(70, 6);
  });

  it("is deterministic at 0/.25/.5/.75/1 and seeking back reproduces the same pose", () => {
    const forward = [0, 0.25, 0.5, 0.75, 1].map((p) => compositionPose(p, layout));
    const backward = [1, 0.75, 0.5, 0.25, 0].map((p) => compositionPose(p, layout)).reverse();
    expect(backward).toEqual(forward);
    expect(forward.map((pose) => Math.round(pose.screen.x))).toEqual([100, 350, 600, 850, 1100]);
    expect(forward[2].screen.y).toBeCloseTo(320, 6); // arc at the middle
    expect(forward.every((pose) => Math.abs(pose.screen.r - 70) < 1e-6)).toBe(true);
    expect(compositionPose(Number.NaN, layout).progress).toBe(0);
  });

  it("controller: masks follow the pose, modes switch, dispose cleans up", () => {
    const style = () => {
      const values = new Map<string, string>();
      return { values, setProperty: (k: string, v: string) => values.set(k, v), removeProperty: (k: string) => values.delete(k), transform: "", width: "", height: "" };
    };
    const element = (rect: { left: number; top: number; width: number; height: number }) => ({
      dataset: {} as Record<string, string>,
      style: style(),
      getBoundingClientRect: () => ({ ...rect, right: rect.left + rect.width, bottom: rect.top + rect.height }),
    });
    const listeners = new Map<string, () => void>();
    vi.stubGlobal("window", { addEventListener: (t: string, h: () => void) => listeners.set(t, h), removeEventListener: (t: string) => listeners.delete(t) });
    const section = element({ left: 0, top: 0, width: 1280, height: 720 });
    const headline = element({ left: 100, top: 300, width: 1000, height: 120 });
    const front = element({ left: 100, top: 300, width: 500, height: 120 });
    const behind = element({ left: 640, top: 300, width: 460, height: 120 });
    const progress = new ProgressValue();
    const poses: number[] = [];
    const handle = attachHybridComposition({
      section: section as never,
      headline: headline as never,
      pathStart: front as never,
      pathEnd: behind as never,
      behindSegments: [behind as never],
      progress,
      camera,
      viewport: () => viewport,
      onPose: (pose) => poses.push(pose.screen.x),
    });
    expect(section.dataset.compositionMode).toBe("dom-only");
    handle.setMode("hybrid");
    progress.set(1);
    const pose = handle.lastPose()!;
    expect(behind.style.values.get("--hc-x")).toBe(`${(pose.screen.x - 640).toFixed(2)}px`);
    expect(behind.style.values.get("--hc-r")).toBe(`${pose.screen.r.toFixed(2)}px`);
    expect(poses.length).toBeGreaterThanOrEqual(3);
    handle.dispose();
    expect(section.dataset.compositionMode).toBeUndefined();
    expect(behind.style.values.size).toBe(0);
    expect(progress.listenerCount).toBe(0);
    expect(listeners.size).toBe(0);
    vi.unstubAllGlobals();
  });
});

describe("long-lived motion scopes (Phase 02.6)", () => {
  it("finished and killed animations leave nothing behind in the scope's GSAP context", () => {
    const scope = new MotionScope("test:long-lived");
    const context = (scope as unknown as { context: { data: unknown[] } }).context;
    const progress = new ProgressValue(0, "test:progress");
    for (let index = 0; index < 50; index += 1) {
      const handle = scope.drive(progress, { from: 0, to: 1, duration: 0.2 })!;
      if (index % 2) handle.seek(1);
      handle.kill();
    }
    expect(scope.timelineCount).toBe(0);
    expect(context.data).toHaveLength(0);
    // Motion created through add() is still owned by the context and cleaned up with the scope.
    const target = { x: 0 };
    const tween = scope.add(() => gsap.to(target, { x: 1, duration: 1 }))!;
    expect(context.data).toHaveLength(1);
    const running = scope.drive(progress, { from: 0, to: 1, duration: 1 })!;
    scope.dispose();
    expect(running.killed).toBe(true);
    expect(running.timeline.isActive()).toBe(false);
    expect(tween.isActive()).toBe(false);
  });

  it("a scope that drives inside another GSAP context does not add its animation there", () => {
    const outer = gsap.context(() => {});
    const scope = new MotionScope("test:nested");
    outer.add(() => {
      scope.drive(new ProgressValue(0, "test:nested"), { duration: 1 });
    });
    expect((outer as unknown as { data: unknown[] }).data).toHaveLength(0);
    outer.revert();
    expect(scope.timelineCount).toBe(1); // only its own scope may end it
    scope.dispose();
    expect(scope.timelineCount).toBe(0);
  });
});
