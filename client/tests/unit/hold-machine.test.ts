import { describe, expect, it } from "vitest";
import { HOLD_POLICIES, HoldMachine, type HoldCancelReason, type HoldMode } from "../../src/experience/interactions/hold/holdMachine";
import { MotionEvents } from "../../src/experience/motion/events";

// Deterministic: time advances only through tick(ms). Event-ordering rule: inputs between ticks are
// applied in call order; completion happens only inside a tick.

const mouse = { kind: "pointer" as const, id: 1, pointerType: "mouse" };
const finger1 = { kind: "pointer" as const, id: 11, pointerType: "touch" };
const finger2 = { kind: "pointer" as const, id: 12, pointerType: "touch" };
const space = { kind: "keyboard" as const, code: "Space" };

const make = (mode: HoldMode) => {
  const events = new MotionEvents();
  return { machine: new HoldMachine(mode, { events }), events };
};
const run = (machine: HoldMachine, ms: number, step = 16) => {
  for (let t = 0; t < ms; t += step) machine.tick(Math.min(step, ms - t));
};
const types = (events: MotionEvents) => events.log.map((e) => e.type);
const MODES: HoldMode[] = ["create", "decode", "transform"];

describe("hold policies", () => {
  it("share one machine with three distinct completion policies and Phase 00 timing", () => {
    expect(HOLD_POLICIES.create).toMatchObject({ completion: "persistent", chargeMs: 1600, provisional: false });
    expect(HOLD_POLICIES.decode).toMatchObject({ completion: "temporary", chargeMs: 1600, provisional: false });
    expect(HOLD_POLICIES.transform).toMatchObject({ completion: "temporary", chargeMs: 1600, provisional: true });
    for (const policy of Object.values(HOLD_POLICIES)) {
      expect(policy.restoreFullMs).toBeGreaterThanOrEqual(400);
      expect(policy.restoreFullMs).toBeLessThanOrEqual(650);
      expect(policy.milestonesMs).toEqual([400, 800, 1200]);
    }
  });
});

describe.each(MODES)("%s: shared behaviour", (mode) => {
  it("press gives immediate charging feedback and progress grows with time", () => {
    const { machine, events } = make(mode);
    expect(machine.press(mouse)).toBe(true);
    expect(machine.state).toBe("charging");
    expect(types(events)).toEqual(["hold-started"]);
    run(machine, 800);
    expect(machine.progress.value).toBeCloseTo(0.5, 5);
    expect(events.log.filter((e) => e.type === "hold-milestone").map((e) => e.detail)).toEqual(["400ms", "800ms"]);
  });

  it("early release restores from the current progress at constant speed", () => {
    const { machine } = make(mode);
    machine.press(mouse);
    run(machine, 800); // 0.5
    machine.release(mouse);
    expect(machine.state).toBe("restoring");
    run(machine, 137.5, 68.75); // 550 ms × 0.25, in steps below the 100 ms clamp
    expect(machine.progress.value).toBeCloseTo(0.25, 5);
    run(machine, 200);
    expect(machine.state).toBe("idle");
    expect(machine.progress.value).toBe(0);
    expect(machine.completions).toBe(0);
  });

  it("re-press during restoration resumes from the current progress (no jump to zero)", () => {
    const { machine } = make(mode);
    machine.press(mouse);
    run(machine, 1200); // 0.75
    machine.release(mouse);
    run(machine, 110, 110); // 0.75 - 0.2 = 0.55
    const before = machine.progress.value;
    expect(machine.press(mouse)).toBe(true);
    expect(machine.state).toBe("charging");
    expect(machine.progress.value).toBe(before);
    machine.tick(16);
    expect(machine.progress.value).toBeCloseTo(before + 0.01, 5);
  });

  it("repeated keydown (same key) does not start twice; other inputs are rejected while owned", () => {
    const { machine, events } = make(mode);
    expect(machine.press(space)).toBe(true);
    expect(machine.press(space)).toBe(false);
    expect(machine.press(mouse)).toBe(false);
    expect(types(events).filter((t) => t === "hold-started")).toHaveLength(1);
    expect(machine.release(mouse)).toBe(false); // stale release by a non-owner
    expect(machine.state).toBe("charging");
    expect(machine.release(space)).toBe(true);
  });

  it("a second finger can neither take over nor complete the first finger's hold", () => {
    const { machine } = make(mode);
    machine.press(finger1);
    expect(machine.press(finger2)).toBe(false);
    run(machine, 600);
    machine.release(finger2);
    expect(machine.state).toBe("charging");
    machine.release(finger1);
    expect(machine.state).toBe("restoring");
  });

  it("time steps are clamped: one huge frame gap (hidden tab) cannot complete a hold", () => {
    const { machine } = make(mode);
    machine.press(mouse);
    machine.tick(60_000);
    expect(machine.progress.value).toBeCloseTo(100 / 1600, 5);
    expect(machine.completions).toBe(0);
  });

  it.each<HoldCancelReason>(["pointer-cancel", "lost-capture", "window-blur", "hidden", "navigation", "scene-replaced", "dialog-opened", "context-lost", "unmount", "focus-lost"])(
    "cancel while charging (%s) restores and clears ownership",
    (reason) => {
      const { machine, events } = make(mode);
      machine.press(finger1);
      run(machine, 500);
      machine.cancel(reason);
      expect(machine.inputOwner).toBeNull();
      expect(machine.state).toBe("restoring");
      expect(events.log.find((e) => e.type === "hold-interrupted")?.detail).toBe(reason);
      run(machine, 1000);
      expect(machine.state).toBe("idle");
      expect(machine.completions).toBe(0);
    },
  );

  it("release before / at / after the completion boundary follows the tick ordering rule", () => {
    const before = make(mode).machine;
    before.press(mouse);
    run(before, 1584); // 0.99
    before.release(mouse);
    expect(before.completions).toBe(0);
    expect(before.state).toBe("restoring");

    const at = make(mode).machine;
    at.press(mouse);
    run(at, 1600); // exactly 1600 ms: completes inside the tick
    expect(at.completions).toBe(1);
    at.release(mouse);
    expect(at.state).toBe(mode === "create" ? "completed" : "restoring");

    const after = make(mode).machine;
    after.press(mouse);
    run(after, 1700);
    after.release(mouse);
    expect(after.completions).toBe(1);
    expect(after.state).toBe(mode === "create" ? "completed" : "restoring");
  });

  it("disabling during a hold cancels it and rejects new presses", () => {
    const { machine } = make(mode);
    machine.press(mouse);
    run(machine, 400);
    machine.setDisabled(true);
    expect(machine.state).toBe("restoring");
    expect(machine.press(mouse)).toBe(false);
  });

  it("a reduced-motion change cancels; with reduced motion restoration is immediate", () => {
    const { machine } = make(mode);
    machine.press(mouse);
    run(machine, 800);
    machine.setReducedMotion(true);
    expect(machine.state).toBe("idle");
    expect(machine.progress.value).toBe(0);
  });

  it("dispose is final and silences late callbacks", () => {
    const { machine } = make(mode);
    machine.press(mouse);
    machine.dispose();
    expect(machine.state).toBe("disposed");
    expect(machine.press(mouse)).toBe(false);
    machine.tick(16);
    machine.cancel("unmount");
    expect(machine.progress.listenerCount).toBe(0);
  });

  it("rapid press/release cycles never overlap or leak", () => {
    const { machine } = make(mode);
    for (let i = 0; i < 20; i += 1) {
      machine.press(mouse);
      machine.tick(16);
      machine.release(mouse);
      machine.tick(8);
    }
    run(machine, 1000);
    expect(machine.state).toBe("idle");
    expect(machine.inputOwner).toBeNull();
    expect(machine.completions).toBe(0);
  });
});

describe("create — persistent completion", () => {
  it("completes once; release keeps the committed state; no repeat completion", () => {
    const { machine, events } = make("create");
    machine.press(mouse);
    run(machine, 1700);
    expect(machine.state).toBe("completed");
    machine.release(mouse);
    run(machine, 2000);
    expect(machine.state).toBe("completed");
    expect(machine.progress.value).toBe(1);
    expect(machine.inputOwner).toBeNull();
    expect(machine.press(space)).toBe(false); // keyboard repeat or new press: no second completion
    expect(events.log.filter((e) => e.type === "hold-completed")).toHaveLength(1);
  });

  it("interruptions after completion keep the committed state", () => {
    for (const reason of ["window-blur", "hidden", "dialog-opened", "context-lost", "reduced-motion-changed"] as HoldCancelReason[]) {
      const { machine } = make("create");
      machine.press(mouse);
      run(machine, 1700);
      machine.cancel(reason);
      expect(machine.state).toBe("completed");
    }
  });

  it("reset is explicit (scene re-entry / diagnostics), never caused by release", () => {
    const { machine } = make("create");
    machine.showCompletedWithoutHold(); // accessible alternative
    expect(machine.state).toBe("completed");
    machine.reset();
    run(machine, 700);
    expect(machine.state).toBe("idle");
  });
});

describe.each<HoldMode>(["decode", "transform"])("%s — temporary completion", (mode) => {
  it("is active only while held; release after completion restores", () => {
    const { machine, events } = make(mode);
    machine.press(mouse);
    run(machine, 1700);
    expect(machine.state).toBe("active");
    run(machine, 3000); // keeps the revealed state while held
    expect(machine.state).toBe("active");
    machine.release(mouse);
    expect(machine.state).toBe("restoring");
    run(machine, 600);
    expect(machine.state).toBe("idle");
    expect(types(events)).toContain("hold-restored");
    expect(events.log.find((e) => e.type === "hold-completed")?.detail).toBe(`${mode}: temporary`);
  });

  it("interruptions after completion restore (never stuck revealed)", () => {
    for (const reason of ["window-blur", "hidden", "navigation", "dialog-opened", "context-lost", "scene-replaced"] as HoldCancelReason[]) {
      const { machine } = make(mode);
      machine.press(finger1);
      run(machine, 1700);
      machine.cancel(reason);
      run(machine, 700);
      expect(machine.state).toBe("idle");
    }
  });

  it("accessible alternative shows the completed state without pressure until ended", () => {
    const { machine } = make(mode);
    machine.showCompletedWithoutHold();
    run(machine, 5000);
    expect(machine.state).toBe("active");
    machine.endAlternative();
    run(machine, 600);
    expect(machine.state).toBe("idle");
  });

  it("a re-press after restoration starts a new, single completion", () => {
    const { machine } = make(mode);
    machine.press(mouse);
    run(machine, 1700);
    machine.release(mouse);
    run(machine, 100);
    machine.press(mouse);
    run(machine, 1700);
    expect(machine.completions).toBe(2);
    expect(machine.state).toBe("active");
  });
});
