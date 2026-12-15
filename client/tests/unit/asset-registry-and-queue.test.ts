import { describe, expect, it } from "vitest";
import { AssetRegistry, AssetValidationError, validateDefinition } from "../../src/experience/assets/AssetRegistry";
import { AssetQueue } from "../../src/experience/assets/AssetQueue";
import type { AssetDefinition, ModelAssetDefinition, TextureAssetDefinition } from "../../src/experience/assets/contracts";

const provenance = { source: "unit test", licence: "project-owned", owner: "ZERO-TO", reviewStatus: "diagnostic" as const };

const model = (id: string, extra: Partial<ModelAssetDefinition> = {}): ModelAssetDefinition => ({
  id,
  family: "model",
  version: "1",
  label: id,
  priority: 2,
  required: true,
  instancing: "clone",
  cache: "retain",
  origin: "diagnostic",
  provenance,
  variants: [
    { id: "ultra", url: `/m/${id}-ultra.glb`, format: "glb", tiers: ["ultra"] },
    { id: "balanced", url: `/m/${id}-balanced.glb`, format: "glb", tiers: ["high", "balanced"] },
    { id: "poster", url: `/m/${id}.png`, format: "poster", tiers: ["lite"] },
  ],
  ...extra,
});

const texture = (id: string, extra: Partial<TextureAssetDefinition> = {}): TextureAssetDefinition => ({
  id,
  family: "texture",
  version: "1",
  label: id,
  priority: 3,
  required: false,
  role: "base-color",
  cache: "retain",
  origin: "diagnostic",
  provenance,
  variants: [{ id: "ktx2", url: `/t/${id}.ktx2`, format: "ktx2", tiers: ["ultra", "high", "balanced", "lite"] }],
  ...extra,
});

describe("Asset Registry", () => {
  it("registers, resolves and rejects duplicate ids", () => {
    const registry = new AssetRegistry({ allowDiagnostic: true });
    registry.register(model("diag/a"));
    expect(registry.resolve("diag/a").family).toBe("model");
    expect(() => registry.register(model("diag/a"))).toThrow(AssetValidationError);
    expect(() => registry.resolve("diag/missing")).toThrow(/Unknown asset/);
  });

  it("resolves variants per tier: exact, else the nearest tier, preferring the cheaper one on a tie", () => {
    const registry = new AssetRegistry({ allowDiagnostic: true });
    registry.register(model("diag/a"), texture("diag/t", { variants: [{ id: "only-ultra", url: "/t.ktx2", format: "ktx2", tiers: ["ultra"] }] }));
    expect(registry.resolveVariant("diag/a", "ultra").id).toBe("ultra");
    expect(registry.resolveVariant("diag/a", "high").id).toBe("balanced");
    expect(registry.resolveVariant("diag/a", "lite").id).toBe("poster");
    expect(registry.resolveVariant("diag/t", "lite").id).toBe("only-ultra");
    const gapped = new AssetRegistry({ allowDiagnostic: true });
    gapped.register(model("diag/g", { variants: [{ id: "u", url: "/u.glb", format: "glb", tiers: ["ultra"] }, { id: "l", url: "/l.png", format: "poster", tiers: ["lite"] }] }));
    expect(gapped.resolveVariant("diag/g", "high").id).toBe("u"); // one tier away beats two tiers away
    const tie = new AssetRegistry({ allowDiagnostic: true });
    tie.register(model("diag/t", { variants: [{ id: "u", url: "/u.glb", format: "glb", tiers: ["ultra"] }, { id: "b", url: "/b.glb", format: "glb", tiers: ["balanced"] }] }));
    expect(tie.resolveVariant("diag/t", "high").id).toBe("b"); // equal distance: cheaper wins
  });

  it("detects missing dependencies, circular dependencies and fallback loops atomically", () => {
    const registry = new AssetRegistry({ allowDiagnostic: true });
    expect(() => registry.register(model("diag/a", { dependencies: ["diag/nope"] }))).toThrow(/missing dependency/);
    expect(() => registry.register(model("diag/a", { dependencies: ["diag/b"] }), model("diag/b", { dependencies: ["diag/a"] }))).toThrow(/circular dependency/);
    expect(() => registry.register(texture("diag/x", { fallback: "diag/y" }), texture("diag/y", { fallback: "diag/x" }))).toThrow(/circular fallback/);
    expect(() => registry.register(model("diag/m", { fallback: "diag/t" }), texture("diag/t"))).toThrow(/is a texture, not a model/);
    expect(registry.list()).toHaveLength(0); // nothing was half-registered
  });

  it("orders dependencies and resolves fallback chains", () => {
    const registry = new AssetRegistry({ allowDiagnostic: true });
    registry.register(texture("diag/env"), texture("diag/c", { dependencies: ["diag/env"] }), model("diag/m", { dependencies: ["diag/c"] }), texture("diag/png"), texture("diag/ktx", { fallback: "diag/png" }));
    expect(registry.dependencyOrder("diag/m")).toEqual(["diag/env", "diag/c", "diag/m"]);
    expect(registry.fallbackChain("diag/ktx")).toEqual(["diag/ktx", "diag/png"]);
  });

  it("validates definitions: local paths, formats, provenance and production rules", () => {
    const bad = model("diag/bad", { variants: [{ id: "x", url: "C:\\workspace\\zero-to\\model.glb", format: "glb", tiers: ["ultra"] }] });
    expect(validateDefinition(bad, { allowDiagnostic: true }).join()).toMatch(/never a local file path/);
    const wrongFormat = texture("diag/w", { variants: [{ id: "x", url: "/x.glb", format: "glb" as never, tiers: ["high"] }] });
    expect(validateDefinition(wrongFormat, { allowDiagnostic: true }).join()).toMatch(/not valid for family texture/);
    const noLicence = texture("diag/n", { provenance: { ...provenance, licence: "" } });
    expect(validateDefinition(noLicence, { allowDiagnostic: true }).join()).toMatch(/provenance.licence/);
    const production = new AssetRegistry({ allowDiagnostic: false });
    expect(() => production.register(model("diag/a"))).toThrow(/diagnostic assets are not allowed/);
    const unreviewed: AssetDefinition = { ...texture("hero/t"), origin: "production" };
    expect(validateDefinition(unreviewed, { allowDiagnostic: false }).join()).toMatch(/cannot have review status "diagnostic"/);
    expect(validateDefinition(model("diag/b", { variants: [] }), { allowDiagnostic: true }).join()).toMatch(/at least one variant/);
  });
});

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve };
}

describe("Asset queue", () => {
  it("bounds concurrency and dispatches by priority, first-in first-out within a priority", async () => {
    const queue = new AssetQueue({ concurrency: 2 });
    const gates = new Map<string, ReturnType<typeof deferred>>();
    const schedule = (key: string, priority: 0 | 1 | 2 | 3 | 4) => {
      gates.set(key, deferred());
      return queue.schedule(key, priority, () => gates.get(key)!.promise);
    };
    schedule("p4-a", 4);
    schedule("p4-b", 4);
    schedule("p1", 1);
    schedule("p0", 0);
    schedule("p2", 2);
    await tick();
    expect(queue.snapshot().running).toBe(2);
    expect(queue.dispatchLog).toEqual(["p0", "p1"]);
    gates.get("p0")!.resolve();
    gates.get("p1")!.resolve();
    await tick();
    expect(queue.dispatchLog).toEqual(["p0", "p1", "p2", "p4-a"]);
    expect(queue.stats.peakRunning).toBe(2);
  });

  it("promotes waiting tasks and cancels waiting and running tasks", async () => {
    const queue = new AssetQueue({ concurrency: 1 });
    const blocker = deferred();
    queue.schedule("blocker", 0, () => blocker.promise);
    let runningSignal: AbortSignal | null = null;
    const late = queue.schedule("late", 4, async () => {});
    const cancelledWaiting = queue.schedule("gone", 1, async () => {});
    await tick();
    late.promote(0);
    cancelledWaiting.cancel();
    const running = queue.schedule("running", 3, (signal) => {
      runningSignal = signal;
      return new Promise((resolve) => signal.addEventListener("abort", () => resolve()));
    });
    blocker.resolve();
    await tick();
    expect(queue.dispatchLog.slice(0, 2)).toEqual(["blocker", "late"]);
    await tick();
    expect(running.state()).toBe("running");
    running.cancel();
    await running.settled;
    expect(runningSignal!.aborted).toBe(true);
    expect(running.state()).toBe("cancelled");
    expect(cancelledWaiting.state()).toBe("cancelled");
    expect(queue.dispatchLog).not.toContain("gone");
    expect(queue.stats).toMatchObject({ cancelledWaiting: 1, cancelledRunning: 1, promotions: 1 });
  });

  it("ages waiting tasks so optional work is not starved by a stream of urgent work", async () => {
    const queue = new AssetQueue({ concurrency: 1, agingStep: 2 });
    queue.schedule("optional", 4, async () => {});
    // Every urgent task schedules the next one: without aging, "optional" would wait for all 20.
    const urgent = (index: number) => {
      queue.schedule(`urgent-${index}`, 0, async () => {
        if (index < 19) urgent(index + 1);
      });
    };
    urgent(0);
    for (let index = 0; index < 60; index += 1) await tick();
    const position = queue.dispatchLog.indexOf("optional");
    expect(queue.dispatchLog).toHaveLength(21);
    expect(position).toBeGreaterThan(0);
    expect(position).toBeLessThan(15);
  });

  it("does not dispatch while paused and resumes in priority order", async () => {
    const queue = new AssetQueue({ concurrency: 4 });
    queue.pause();
    queue.schedule("b", 3, async () => {});
    queue.schedule("a", 1, async () => {});
    await tick();
    expect(queue.dispatchLog).toEqual([]);
    queue.resume();
    await tick();
    expect(queue.dispatchLog).toEqual(["a", "b"]);
  });
});
