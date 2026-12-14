import { describe, expect, it, vi } from "vitest";
import { ProgressValue, clampProgress, mix } from "../../src/experience/motion/progress";
import { MOTION_PRIORITY, MotionOwnership } from "../../src/experience/motion/ownership";
import { MotionScheduler, type MotionTicker } from "../../src/experience/motion/scheduler";
import { MotionEvents } from "../../src/experience/motion/events";
import { InputOwnership } from "../../src/experience/interactions/input";
import type { RenderBridge } from "../../src/experience/rendering/renderBridge";

class ManualTicker implements MotionTicker {
  listeners: Array<(time: number, delta: number) => void> = [];
  time = 0;
  add(callback: (time: number, delta: number) => void) {
    this.listeners.push(callback);
  }
  remove(callback: (time: number, delta: number) => void) {
    this.listeners = this.listeners.filter((listener) => listener !== callback);
  }
  advance(ms: number) {
    this.time += ms;
    for (const listener of [...this.listeners]) listener(this.time / 1000, ms);
  }
}

describe("normalized progress", () => {
  it("clamps out-of-range values and infinities, rejects NaN", () => {
    const progress = new ProgressValue(0.5);
    expect(progress.set(2)).toBe(true);
    expect(progress.value).toBe(1);
    progress.set(-Infinity);
    expect(progress.value).toBe(0);
    progress.set(Infinity);
    expect(progress.value).toBe(1);
    expect(progress.set(Number.NaN)).toBe(false);
    expect(progress.set("0.3" as unknown as number)).toBe(false);
    expect(progress.value).toBe(1);
    expect(progress.rejected).toBe(2);
    expect(new ProgressValue(Number.NaN).value).toBe(0);
    expect(clampProgress(-0.1)).toBe(0);
  });

  it("tracks direction and notifies only on change", () => {
    const progress = new ProgressValue();
    const seen: Array<[number, number]> = [];
    progress.subscribe((value, direction) => seen.push([value, direction]));
    progress.set(0.25);
    progress.set(0.25);
    progress.set(0.75);
    progress.set(0.5);
    expect(seen).toEqual([[0.25, 1], [0.75, 1], [0.5, -1]]);
    progress.reset();
    expect(progress.direction).toBe(0);
  });

  it("seeking backward reproduces the same consumer state (no history dependence)", () => {
    const progress = new ProgressValue();
    const state = { x: 0, opacity: 0 };
    progress.subscribe((value) => {
      state.x = mix(-2, 2, value);
      state.opacity = mix(0.35, 1, value);
    }, { immediate: true });
    const at = (value: number) => {
      progress.seek(value);
      return { ...state };
    };
    const forward = [0, 0.25, 0.5, 0.75, 1].map(at);
    const backward = [1, 0.75, 0.5, 0.25, 0].map(at).reverse();
    expect(backward).toEqual(forward);
    expect(forward.map((s) => s.x)).toEqual([-2, -1, 0, 1, 2]);
  });

  it("suspends notifications and resumes with one notification", () => {
    const progress = new ProgressValue();
    const listener = vi.fn();
    progress.subscribe(listener);
    progress.suspend();
    progress.set(0.2);
    progress.set(0.4);
    expect(listener).not.toHaveBeenCalled();
    progress.resume();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith(0.4, 1);
  });

  it("cleans up subscriptions and stops after dispose", () => {
    const progress = new ProgressValue();
    const off = progress.subscribe(() => {});
    expect(progress.listenerCount).toBe(1);
    off();
    expect(progress.listenerCount).toBe(0);
    progress.subscribe(() => {});
    progress.dispose();
    expect(progress.listenerCount).toBe(0);
    expect(progress.set(0.5)).toBe(false);
  });
});

describe("motion ownership", () => {
  it("grants free properties, denies equal or lower priority, preempts lower priority", () => {
    const ownership = new MotionOwnership();
    const target = {};
    const onPreempt = vi.fn();
    const ambient = ownership.claim({ target, property: "rotation", owner: "ambient", priority: MOTION_PRIORITY.AMBIENT, onPreempt });
    expect(ambient?.active).toBe(true);
    expect(ownership.claim({ target, property: "rotation", owner: "pointer", priority: MOTION_PRIORITY.AMBIENT })).toBeNull();
    const hold = ownership.claim({ target, property: "rotation", owner: "hold", priority: MOTION_PRIORITY.HOLD });
    expect(hold?.active).toBe(true);
    expect(ambient?.active).toBe(false);
    expect(onPreempt).toHaveBeenCalledWith({ by: "hold", priority: MOTION_PRIORITY.HOLD });
    // scroll while hold owns the property: denied; other properties stay free
    expect(ownership.claim({ target, property: "rotation", owner: "scroll", priority: MOTION_PRIORITY.SCROLL })).toBeNull();
    expect(ownership.claim({ target, property: "position", owner: "scroll", priority: MOTION_PRIORITY.SCROLL })).not.toBeNull();
    // an interruption (menu) preempts the hold; route exit preempts everything below it
    expect(ownership.claim({ target, property: "rotation", owner: "menu", priority: MOTION_PRIORITY.INTERRUPTION })?.owner).toBe("menu");
    expect(ownership.claim({ target, property: "rotation", owner: "exit", priority: MOTION_PRIORITY.SCENE_EXIT })?.owner).toBe("exit");
    expect(ownership.preemptions).toBe(3);
    expect(ownership.denials).toBe(2);
  });

  it("transfers, releases by owner and keeps unrelated targets independent", () => {
    const ownership = new MotionOwnership();
    const camera = {};
    const mesh = {};
    const claim = ownership.claim({ target: camera, property: "position", owner: "scene", priority: MOTION_PRIORITY.SCROLL })!;
    ownership.claim({ target: mesh, property: "scale", owner: "scene", priority: MOTION_PRIORITY.SCROLL });
    ownership.claim({ target: mesh, property: "opacity", owner: "dom-feature", priority: MOTION_PRIORITY.AMBIENT });
    const moved = ownership.transfer(claim, "transition#3", MOTION_PRIORITY.TRANSITION);
    expect(ownership.ownerOf(camera, "position")).toBe("transition#3");
    expect(moved?.priority).toBe(MOTION_PRIORITY.TRANSITION);
    expect(ownership.releaseOwner("scene")).toBe(1);
    expect(ownership.ownerOf(mesh, "scale")).toBeNull();
    expect(ownership.ownerOf(mesh, "opacity")).toBe("dom-feature");
    moved?.release();
    moved?.release();
    expect(ownership.size).toBe(1);
  });
});

describe("motion scheduler", () => {
  const bridge = (available: boolean) => {
    const invalidate = vi.fn();
    return { bridge: { invalidate, isAvailable: () => available, director: {} } as unknown as RenderBridge, invalidate };
  };

  it("runs frame callbacks without any renderer (DOM-only)", () => {
    const ticker = new ManualTicker();
    const scheduler = new MotionScheduler(ticker, () => null);
    const frames: number[] = [];
    const off = scheduler.subscribeFrame((delta) => frames.push(delta));
    ticker.advance(16);
    ticker.advance(17);
    expect(frames).toEqual([16, 17]);
    expect(scheduler.requestRender()).toBe(false);
    expect(scheduler.stats().renderRequestsRefused).toBe(1);
    off();
  });

  it("multiplexes all subscribers on ONE ticker listener and detaches when idle", () => {
    const ticker = new ManualTicker();
    const scheduler = new MotionScheduler(ticker, () => null);
    const offs = [scheduler.subscribeFrame(() => {}), scheduler.subscribeFrame(() => {}), scheduler.subscribeFrame(() => {})];
    expect(ticker.listeners).toHaveLength(1);
    offs[0]();
    offs[1]();
    expect(ticker.listeners).toHaveLength(1);
    offs[2]();
    expect(ticker.listeners).toHaveLength(0);
    expect(scheduler.stats()).toMatchObject({ frameSubscribers: 0, tickerListenerAttached: false });
    // repeated initialization does not stack listeners
    for (let i = 0; i < 5; i += 1) scheduler.subscribeFrame(() => {})();
    expect(ticker.listeners).toHaveLength(0);
  });

  it("requests renderer frames only while a usable renderer exists", () => {
    const ticker = new ManualTicker();
    let current = bridge(true);
    const scheduler = new MotionScheduler(ticker, () => current.bridge);
    expect(scheduler.requestRender()).toBe(true);
    expect(current.invalidate).toHaveBeenCalledTimes(1);
    current = bridge(false); // context lost
    expect(scheduler.requestRender()).toBe(false);
    expect(current.invalidate).not.toHaveBeenCalled();
    expect(scheduler.stats()).toMatchObject({ renderRequests: 1, renderRequestsRefused: 1 });
  });

  it("a ticker that ticks synchronously when woken never runs a subscriber inside its own subscribe call", () => {
    // Regression (found by the stability run): GSAP's wake() dispatches a tick synchronously.
    const ticker = new ManualTicker();
    const add = ticker.add.bind(ticker);
    ticker.add = (callback) => {
      add(callback);
      ticker.advance(16); // simulate wake() → _tick(2)
    };
    const scheduler = new MotionScheduler(ticker, () => null);
    const calls: number[] = [];
    let returned = false;
    const off = scheduler.subscribeFrame(() => calls.push(returned ? 1 : 0));
    returned = true;
    expect(calls).toEqual([]); // not called before subscribeFrame returned
    ticker.advance(16);
    expect(calls).toEqual([1]);
    off();
    expect(ticker.listeners).toHaveLength(0);
  });

  it("isolates a failing frame callback", () => {
    const ticker = new ManualTicker();
    const scheduler = new MotionScheduler(ticker, () => null);
    const ok = vi.fn();
    scheduler.subscribeFrame(() => {
      throw new Error("consumer");
    });
    scheduler.subscribeFrame(ok);
    ticker.advance(16);
    expect(ok).toHaveBeenCalledTimes(1);
  });
});

describe("motion events and input ownership", () => {
  it("keeps a bounded log with owners and sequence numbers", () => {
    const events = new MotionEvents(3);
    for (let i = 0; i < 5; i += 1) events.emit("motion-started", `owner-${i}`);
    expect(events.log.map((e) => e.sequence)).toEqual([3, 4, 5]);
    expect(events.log[0].owner).toBe("owner-2");
  });

  it("lets one input own an interaction; stale releases are ignored", () => {
    const input = new InputOwnership();
    const finger1 = { kind: "pointer" as const, id: 1, pointerType: "touch" };
    const finger2 = { kind: "pointer" as const, id: 2, pointerType: "touch" };
    const space = { kind: "keyboard" as const, code: "Space" };
    expect(input.acquire(finger1)).toBe(true);
    expect(input.acquire(finger2)).toBe(false);
    expect(input.acquire(space)).toBe(false);
    expect(input.release(finger2)).toBe(false);
    expect(input.owner).toEqual(finger1);
    expect(input.release(finger1)).toBe(true);
    expect(input.acquire(space)).toBe(true);
    expect(input.rejected).toBe(2);
  });
});
