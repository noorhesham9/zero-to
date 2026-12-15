import { describe, expect, it, vi } from "vitest";
import { SceneDirector, type DirectorEvent } from "../../src/experience/scenes/SceneDirector";
import { SceneRegistry } from "../../src/experience/scenes/SceneRegistry";
import type { SceneDefinition, SceneExitReason } from "../../src/experience/scenes/contracts";
import { ResourceLedger, SharedResourceRegistry } from "../../src/experience/resources/ResourceScope";

// Deterministic lifecycle tests: timing is controlled with explicit gates (deferred promises),
// never with sleeps. flush() only drains already-settled promise chains.

interface Deferred {
  promise: Promise<void>;
  resolve: () => void;
}
const deferred = (): Deferred => {
  let resolve = () => {};
  const promise = new Promise<void>((r) => (resolve = r));
  return { promise, resolve };
};
const flush = async () => {
  for (let i = 0; i < 5; i += 1) await new Promise((r) => setTimeout(r, 0));
};

class FakeResource {
  disposed = 0;
  dispose() {
    this.disposed += 1;
  }
}

function fakeScene(id: string) {
  const state = {
    loads: 0,
    loadGate: null as Deferred | null,
    prepareGate: null as Deferred | null,
    failPrepare: false,
    failEnter: false,
    resources: [] as FakeResource[],
    signals: [] as AbortSignal[],
    enters: 0,
    exits: [] as SceneExitReason[],
    disposeCalls: 0,
  };
  const definition: SceneDefinition = {
    id,
    kind: "diagnostic",
    label: id,
    load: async () => {
      state.loads += 1;
      if (state.loadGate) await state.loadGate.promise;
      return {
        prepare: async (context) => {
          state.resources.push(context.resources.own(new FakeResource(), "geometry"));
          state.signals.push(context.signal);
          if (state.prepareGate) await state.prepareGate.promise;
          if (state.failPrepare) throw new Error(`prepare ${id} failed`);
          return {
            View: () => null,
            enter: () => {
              if (state.failEnter) throw new Error(`enter ${id} failed`);
              state.enters += 1;
            },
            exit: (reason) => state.exits.push(reason),
            dispose: () => {
              state.disposeCalls += 1;
            },
          };
        },
      };
    },
  };
  return { definition, state };
}

function setup(ids = ["a", "b", "c"], prepareTimeoutMs?: number) {
  const registry = new SceneRegistry();
  const scenes = Object.fromEntries(ids.map((id) => [id, fakeScene(id)]));
  for (const scene of Object.values(scenes)) registry.register(scene.definition);
  const ledger = new ResourceLedger();
  const events: DirectorEvent[] = [];
  let activeCount = 0;
  let maxActive = 0;
  const activations: string[] = [];
  const director = new SceneDirector({
    prepareTimeoutMs,
    registry,
    ledger,
    shared: new SharedResourceRegistry(ledger),
    onEvent: (event) => events.push(event),
    hooks: {
      onActivate: (scene) => {
        activations.push(scene.id);
        activeCount += 1;
        maxActive = Math.max(maxActive, activeCount);
      },
      onDeactivate: () => {
        activeCount -= 1;
      },
    },
  });
  return { director, scenes, ledger, events, activations, maxActive: () => maxActive };
}

describe("Scene Director", () => {
  it("starts idle with nothing requested", () => {
    const { director } = setup();
    expect(director.getSnapshot()).toMatchObject({ status: "idle", requestedId: null, pendingId: null, activeId: null, generation: 0 });
  });

  it("loads, prepares, enters and activates a scene", async () => {
    const { director, scenes, activations } = setup();
    director.request("a");
    expect(director.getSnapshot()).toMatchObject({ status: "loading", pendingId: "a", activeId: null });
    await flush();
    expect(director.getSnapshot()).toMatchObject({ status: "active", activeId: "a", pendingId: null });
    expect(scenes.a.state.enters).toBe(1);
    expect(activations).toEqual(["a"]);
  });

  it("keeps the previous scene active while the next prepares, then replaces and disposes it", async () => {
    const { director, scenes } = setup();
    director.request("a");
    await flush();
    scenes.b.state.prepareGate = deferred();
    director.request("b");
    await flush();
    expect(director.getSnapshot()).toMatchObject({ status: "preparing", activeId: "a", pendingId: "b" });
    expect(scenes.a.state.resources[0].disposed).toBe(0);
    scenes.b.state.prepareGate.resolve();
    await flush();
    expect(director.getSnapshot()).toMatchObject({ status: "active", activeId: "b" });
    expect(scenes.a.state.exits).toEqual(["replaced"]);
    expect(scenes.a.state.resources[0].disposed).toBe(1);
    expect(scenes.b.state.resources[0].disposed).toBe(0);
  });

  it("de-duplicates repeated requests for a pending or active scene", async () => {
    const { director, scenes, events } = setup();
    director.request("a");
    director.request("a");
    director.request("a");
    await flush();
    director.request("a");
    expect(scenes.a.state.loads).toBe(1);
    expect(scenes.a.state.enters).toBe(1);
    expect(events.filter((e) => e.type === "dedupe")).toHaveLength(3);
  });

  it("latest request wins: A → B → C with B slow to load; B never activates", async () => {
    const { director, scenes, activations } = setup();
    scenes.b.state.loadGate = deferred();
    director.request("a");
    director.request("b");
    director.request("c");
    await flush();
    expect(director.getSnapshot()).toMatchObject({ status: "active", activeId: "c" });
    scenes.b.state.loadGate.resolve();
    await flush();
    expect(director.getSnapshot().activeId).toBe("c");
    expect(activations).toEqual(["c"]);
    expect(scenes.b.state.resources).toHaveLength(0); // its prepare never started
    expect(scenes.a.state.signals[0]?.aborted ?? true).toBe(true);
  });

  it("cancels a slow preparation, releases what it allocated at once, and disposes the late result", async () => {
    const { director, scenes, events, ledger } = setup();
    scenes.b.state.prepareGate = deferred();
    director.request("b");
    await flush();
    expect(scenes.b.state.resources).toHaveLength(1);
    director.request("c");
    expect(scenes.b.state.signals[0].aborted).toBe(true);
    expect(scenes.b.state.resources[0].disposed).toBe(1); // released on cancellation, before B settles
    await flush();
    expect(director.getSnapshot().activeId).toBe("c");
    scenes.b.state.prepareGate.resolve();
    await flush();
    expect(director.getSnapshot().activeId).toBe("c");
    expect(scenes.b.state.enters).toBe(0);
    expect(scenes.b.state.disposeCalls).toBe(1); // late PreparedScene.dispose()
    expect(scenes.b.state.resources[0].disposed).toBe(1); // never twice
    expect(events.some((e) => e.type === "discard-late" && e.sceneId === "b")).toBe(true);
    expect(ledger.snapshot().kinds.geometry.live).toBe(1); // only C's resource
  });

  it("a failed preparation leaves no active scene, releases resources and is not retried automatically", async () => {
    const { director, scenes } = setup();
    director.request("a");
    await flush();
    scenes.b.state.failPrepare = true;
    director.request("b");
    await flush();
    expect(director.getSnapshot()).toMatchObject({ status: "failed", failedId: "b", activeId: null });
    expect(director.getSnapshot().error).toContain("prepare b failed");
    expect(scenes.b.state.resources[0].disposed).toBe(1);
    expect(scenes.a.state.exits).toEqual(["failed"]);
    expect(scenes.a.state.resources[0].disposed).toBe(1);
    director.request("b");
    await flush();
    expect(scenes.b.state.loads).toBe(1);
    scenes.b.state.failPrepare = false;
    director.retryFailed();
    await flush();
    expect(director.getSnapshot()).toMatchObject({ status: "active", activeId: "b" });
  });

  it("a failed activation (enter throws) is contained", async () => {
    const { director, scenes, activations } = setup();
    scenes.a.state.failEnter = true;
    director.request("a");
    await flush();
    expect(director.getSnapshot()).toMatchObject({ status: "failed", failedId: "a", activeId: null });
    expect(scenes.a.state.resources[0].disposed).toBe(1);
    expect(activations).toEqual([]);
  });

  it("reports an unknown scene as a failure without throwing", () => {
    const { director } = setup();
    expect(() => director.request("missing")).not.toThrow();
    expect(director.getSnapshot()).toMatchObject({ status: "failed", failedId: "missing" });
    expect(director.getSnapshot().error).toContain("UnknownSceneError");
  });

  it("a route without a scene (null) clears the active scene", async () => {
    const { director, scenes, ledger } = setup();
    director.request("a");
    await flush();
    director.request(null);
    expect(director.getSnapshot()).toMatchObject({ status: "idle", activeId: null, requestedId: null });
    expect(scenes.a.state.exits).toEqual(["cleared"]);
    expect(ledger.live()).toBe(0);
  });

  it("returning to the still-active scene cancels the newer pending request without re-entering", async () => {
    const { director, scenes } = setup();
    director.request("a");
    await flush();
    scenes.b.state.prepareGate = deferred();
    director.request("b");
    await flush();
    director.request("a");
    expect(director.getSnapshot()).toMatchObject({ status: "active", activeId: "a", pendingId: null });
    scenes.b.state.prepareGate.resolve();
    await flush();
    expect(director.getSnapshot().activeId).toBe("a");
    expect(scenes.a.state.enters).toBe(1);
    expect(scenes.b.state.resources[0].disposed).toBe(1);
  });

  it("navigating back to an earlier scene prepares it afresh", async () => {
    const { director, scenes, activations } = setup();
    director.request("a");
    await flush();
    director.request("b");
    await flush();
    director.request("a");
    await flush();
    expect(activations).toEqual(["a", "b", "a"]);
    expect(scenes.a.state.resources.map((r) => r.disposed)).toEqual([1, 0]);
  });

  it("shutdown during preparation cancels it, disposes everything and is final", async () => {
    const { director, scenes, ledger } = setup();
    director.request("a");
    await flush();
    scenes.b.state.prepareGate = deferred();
    director.request("b");
    await flush();
    director.shutdown();
    director.shutdown();
    expect(director.getSnapshot()).toMatchObject({ status: "shutdown", activeId: null, pendingId: null });
    expect(scenes.b.state.signals[0].aborted).toBe(true);
    scenes.b.state.prepareGate.resolve();
    await flush();
    director.request("c");
    await flush();
    expect(director.getSnapshot().status).toBe("shutdown");
    expect(scenes.c.state.loads).toBe(0);
    expect(ledger.live()).toBe(0);
  });

  it("context loss during preparation: cancel, suspend, then resume only the latest request", async () => {
    const { director, scenes, ledger } = setup();
    director.request("a");
    await flush();
    scenes.b.state.prepareGate = deferred();
    director.request("b");
    await flush();
    director.suspend();
    expect(director.getSnapshot()).toMatchObject({ status: "suspended", activeId: null, requestedId: "b" });
    expect(scenes.a.state.exits).toEqual(["context-lost"]);
    expect(scenes.b.state.signals[0].aborted).toBe(true);
    director.request("c"); // requested while lost: remembered, not prepared
    await flush();
    expect(scenes.c.state.loads).toBe(0);
    scenes.b.state.prepareGate.resolve();
    await flush();
    expect(ledger.live()).toBe(0);
    director.resume();
    await flush();
    expect(director.getSnapshot()).toMatchObject({ status: "active", activeId: "c" });
    expect(scenes.b.state.enters).toBe(0);
  });

  it("defers disposal of a retired scene until the attached view has committed", async () => {
    const { director, scenes } = setup();
    const detach = director.attachView();
    director.request("a");
    await flush();
    director.request("b");
    await flush();
    expect(director.getSnapshot().activeId).toBe("b");
    expect(scenes.a.state.resources[0].disposed).toBe(0); // the view may still render A
    director.viewCommitted();
    expect(scenes.a.state.resources[0].disposed).toBe(1);
    detach();
  });

  it("never has more than one active scene or leaks resources under rapid interleaved requests", async () => {
    const { director, scenes, ledger, maxActive } = setup();
    const order = ["a", "b", "c", null, "b", "a", "a", "c", null, null, "c", "b"] as const;
    for (let round = 0; round < 5; round += 1) {
      for (const [index, id] of order.entries()) {
        if (id && index % 3 === 0) scenes[id].state.prepareGate = deferred();
        director.request(id);
        if (index % 2 === 0) await flush();
        for (const scene of Object.values(scenes)) {
          if (index % 4 === 0) scene.state.prepareGate?.resolve();
        }
      }
      for (const scene of Object.values(scenes)) scene.state.prepareGate?.resolve();
      await flush();
    }
    expect(maxActive()).toBe(1);
    const active = director.getSnapshot().activeId;
    expect(active).toBe("b");
    expect(ledger.live()).toBe(1); // exactly the active scene's resource
    for (const scene of Object.values(scenes)) for (const resource of scene.state.resources) expect(resource.disposed).toBeLessThanOrEqual(1);
  });

  it("never lets a hook or event listener error break the lifecycle", async () => {
    const registry = new SceneRegistry();
    const a = fakeScene("a");
    registry.register(a.definition);
    const director = new SceneDirector({
      registry,
      onEvent: () => {
        throw new Error("listener");
      },
      hooks: { onActivate: vi.fn(() => { throw new Error("hook"); }) },
    });
    director.request("a");
    await flush();
    expect(director.getSnapshot().activeId).toBe("a");
  });

  it("a preparation that never settles ends in failure after the limit; its late result never activates (Phase 02.6)", async () => {
    const { director, scenes, ledger, events, activations } = setup(["a", "b"], 80);
    scenes.a.state.prepareGate = deferred();
    director.request("a");
    await vi.waitFor(() => expect(director.getSnapshot().status).toBe("failed"), { timeout: 3000 });
    expect(director.getSnapshot()).toMatchObject({ activeId: null, pendingId: null, failedId: "a" });
    expect(scenes.a.state.signals[0].aborted).toBe(true);
    expect(scenes.a.state.resources[0].disposed).toBe(1);
    director.request("b");
    scenes.a.state.prepareGate.resolve();
    await flush();
    expect(director.getSnapshot().activeId).toBe("b");
    expect(activations).toEqual(["b"]);
    expect(events.some((event) => event.type === "discard-late" && event.sceneId === "a")).toBe(true);
    expect(ledger.disposalErrors).toBe(0);
    // A module that never loads is limited in the same way, and a retry is possible.
    scenes.a.state.loadGate = deferred();
    director.request("a");
    await vi.waitFor(() => expect(director.getSnapshot().status).toBe("failed"), { timeout: 3000 });
    scenes.a.state.loadGate = null;
    scenes.a.state.prepareGate = null;
    director.retryFailed();
    await flush();
    expect(director.getSnapshot().activeId).toBe("a");
    await new Promise((resolve) => setTimeout(resolve, 150)); // the limit does not outlive preparation
    expect(director.getSnapshot().status).toBe("active");
  });
});
