import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AssetManager, type FamilyLoader, type LoaderModules } from "../../src/experience/assets/AssetManager";
import { AssetRegistry } from "../../src/experience/assets/AssetRegistry";
import { AssetQueue } from "../../src/experience/assets/AssetQueue";
import { ProgressGroup } from "../../src/experience/assets/progress";
import { VariantSlot } from "../../src/experience/assets/VariantSlot";
import { ResourceLedger, ResourceScope } from "../../src/experience/resources/ResourceScope";
import type { ModelAssetDefinition } from "../../src/experience/assets/contracts";

const provenance = { source: "unit test", licence: "project-owned", owner: "ZERO-TO", reviewStatus: "diagnostic" as const };
const def = (id: string, extra: Partial<ModelAssetDefinition> = {}): ModelAssetDefinition => ({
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
    { id: "ultra", url: `/a/${id}-ultra.bin`, format: "glb", tiers: ["ultra"] },
    { id: "high", url: `/a/${id}-high.bin`, format: "glb", tiers: ["high", "balanced", "lite"] },
  ],
  ...extra,
});

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const flush = async (times = 6) => {
  for (let index = 0; index < times; index += 1) await tick();
};

// ---- controllable network -------------------------------------------------------------------------
interface Served {
  status?: number;
  size?: number;
  encoding?: string;
  /** Hold the body open until release() is called. */
  hold?: boolean;
}
const network = {
  routes: new Map<string, Served>(),
  calls: [] as string[],
  aborted: [] as string[],
  holds: new Map<string, () => void>(),
};
function fakeFetch(input: string | URL | Request, init?: RequestInit) {
  const url = String(input);
  network.calls.push(url);
  const path = new URL(url).pathname;
  const served = network.routes.get(path) ?? { status: 404 };
  if ((served.status ?? 200) !== 200) return Promise.resolve(new Response("missing", { status: served.status }));
  const size = served.size ?? 100;
  const headers: Record<string, string> = {};
  if (!served.encoding) headers["content-length"] = String(size);
  else headers["content-encoding"] = served.encoding;
  const signal = init?.signal;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const half = Math.floor(size / 2);
      controller.enqueue(new Uint8Array(half));
      const finish = () => {
        controller.enqueue(new Uint8Array(size - half));
        controller.close();
      };
      signal?.addEventListener("abort", () => {
        network.aborted.push(path);
        controller.error(new DOMException("Aborted", "AbortError"));
      });
      if (served.hold) network.holds.set(path, finish);
      else finish();
    },
  });
  return Promise.resolve(new Response(body, { status: 200, headers }));
}

// ---- controllable decoding --------------------------------------------------------------------------
class FakeResource {
  disposed = 0;
  dispose() {
    this.disposed += 1;
  }
}
const decodeGates = new Map<string, { promise: Promise<void>; release: () => void }>();
function holdDecode(id: string) {
  let release!: () => void;
  const promise = new Promise<void>((done) => (release = done));
  decodeGates.set(id, { promise, release });
}
let rebuildCalls = 0;
const fakeModelLoader: FamilyLoader = async (context) => {
  const fetched = await context.fetch(context.url);
  context.stage("decoding");
  await decodeGates.get(context.definition.id)?.promise;
  const geometry = context.track(new FakeResource(), "geometry");
  const material = context.track(new FakeResource(), "material");
  const gpu = context.definition.id.includes("gpu");
  return {
    value: { id: context.definition.id, variant: context.variant.id, geometry, material },
    bytesEstimate: fetched.buffer.byteLength,
    ...(gpu
      ? {
          gpuGeneration: context.gpu.generation(),
          rebuild: async () => {
            rebuildCalls += 1;
          },
        }
      : {}),
  };
};
const loaders: LoaderModules = {
  model: async () => fakeModelLoader,
  texture: async () => fakeModelLoader,
  environment: async () => fakeModelLoader,
  image: async () => fakeModelLoader,
};

function setup(definitions: ModelAssetDefinition[], options: { concurrency?: number; maxEntries?: number; maxBytes?: number } = {}) {
  const registry = new AssetRegistry({ allowDiagnostic: true });
  registry.register(...definitions);
  const ledger = new ResourceLedger();
  const manager = new AssetManager({
    registry,
    loaders,
    ledger,
    queue: new AssetQueue({ concurrency: options.concurrency ?? 4 }),
    cache: { maxEntries: options.maxEntries ?? 8, maxBytes: options.maxBytes ?? 1_000_000 },
    resolveUrl: (url, base) => new URL(url, base ?? "http://assets.test/").href,
    retryDelayMs: 1,
  });
  for (const definition of definitions) for (const variant of definition.variants) if (!network.routes.has(variant.url)) network.routes.set(variant.url, { size: 100 });
  return { registry, ledger, manager };
}

beforeEach(() => {
  network.routes.clear();
  network.calls.length = 0;
  network.aborted.length = 0;
  network.holds.clear();
  decodeGates.clear();
  rebuildCalls = 0;
  vi.stubGlobal("fetch", fakeFetch);
});
afterEach(() => vi.unstubAllGlobals());

describe("Asset Manager — deduplication, cache and ownership", () => {
  it("deduplicates concurrent requests for the same variant into one transfer", async () => {
    const { manager, ledger } = setup([def("diag/a")]);
    const first = manager.acquire("diag/a", { consumer: "one", tier: "high" });
    const second = manager.acquire("diag/a", { consumer: "two", tier: "high" });
    const [a, b] = await Promise.all([first.ready, second.ready]);
    expect(a).toBe(b);
    expect(network.calls).toHaveLength(1);
    expect(manager.counters.deduplicated).toBe(1);
    expect(manager.snapshot().entries[0]).toMatchObject({ refs: 2, stage: "ready", consumers: { one: 1, two: 1 } });
    expect(ledger.live("geometry")).toBe(1);
  });

  it("keeps a released 'retain' asset cached and serves the next request from cache", async () => {
    const { manager } = setup([def("diag/a")]);
    const first = manager.acquire("diag/a", { consumer: "one" });
    await first.ready;
    first.release();
    first.release(); // idempotent
    expect(manager.snapshot().cache.retainedUnused).toBe(1);
    const again = manager.acquire("diag/a", { consumer: "two" });
    await again.ready;
    expect(again.progress().fromCache).toBe(true);
    expect(manager.counters.cacheHits).toBe(1);
    expect(network.calls).toHaveLength(1);
  });

  it("disposes a 'release' asset as soon as its last consumer leaves", async () => {
    const { manager, ledger } = setup([def("diag/r", { cache: "release" })]);
    const handle = manager.acquire("diag/r", { consumer: "one" });
    await handle.ready;
    expect(ledger.live()).toBe(2);
    handle.release();
    expect(ledger.live()).toBe(0);
    expect(manager.snapshot().entries).toHaveLength(0);
  });

  it("evicts least-recently-used UNUSED entries within the budget and never evicts active ones", async () => {
    const { manager, ledger } = setup([def("diag/a"), def("diag/b"), def("diag/c")], { maxEntries: 1 });
    const a = manager.acquire("diag/a", { consumer: "x" });
    await a.ready;
    a.release();
    const b = manager.acquire("diag/b", { consumer: "x" });
    await b.ready;
    b.release();
    expect(manager.snapshot().entries.map((entry) => entry.id)).toEqual(["diag/b"]);
    expect(manager.counters.evictions).toBe(1);
    const c = manager.acquire("diag/c", { consumer: "active" });
    await c.ready;
    manager.setBudget({ maxEntries: 0, maxBytes: 0 });
    const ids = manager.snapshot().entries.map((entry) => entry.id);
    expect(ids).toEqual(["diag/c"]); // active entry kept even though the cache is over budget
    expect(manager.snapshot().cache.overBudget).toBe(true);
    c.release();
    expect(manager.snapshot().entries).toHaveLength(0);
    expect(ledger.live()).toBe(0);
    expect(ledger.repeatedDisposals).toBe(0);
  });
});

describe("Asset Manager — cancellation", () => {
  it("aborts the transfer when the only consumer releases during fetching", async () => {
    network.routes.set("/a/diag/a-high.bin", { size: 100, hold: true });
    const { manager, ledger } = setup([def("diag/a")]);
    const handle = manager.acquire("diag/a", { consumer: "one" });
    await flush();
    expect(handle.progress().stage).toBe("fetching");
    handle.release();
    await expect(handle.ready).rejects.toMatchObject({ code: "cancelled" });
    await flush();
    expect(network.aborted).toEqual(["/a/diag/a-high.bin"]);
    expect(manager.counters.cancelledTransfers).toBe(1);
    expect(manager.snapshot().entries).toHaveLength(0);
    expect(ledger.live()).toBe(0);
  });

  it("removes a waiting task without any transfer when released while queued", async () => {
    network.routes.set("/a/diag/block-high.bin", { size: 10, hold: true });
    const { manager } = setup([def("diag/block"), def("diag/q")], { concurrency: 1 });
    const blocker = manager.acquire("diag/block", { consumer: "b" });
    const queued = manager.acquire("diag/q", { consumer: "q" });
    await flush();
    expect(queued.progress().stage).toBe("queued");
    queued.release();
    await expect(queued.ready).rejects.toMatchObject({ code: "cancelled" });
    expect(manager.counters.cancelledQueued).toBe(1);
    network.holds.get("/a/diag/block-high.bin")!();
    await blocker.ready;
    expect(network.calls.some((url) => url.includes("diag/q"))).toBe(false);
  });

  it("keeps the shared transfer alive when one of two consumers cancels", async () => {
    network.routes.set("/a/diag/a-high.bin", { size: 100, hold: true });
    const { manager } = setup([def("diag/a")]);
    const leaving = manager.acquire("diag/a", { consumer: "leaving" });
    const staying = manager.acquire("diag/a", { consumer: "staying" });
    await flush();
    leaving.release();
    network.holds.get("/a/diag/a-high.bin")!();
    await expect(staying.ready).resolves.toMatchObject({ id: "diag/a" });
    await expect(leaving.ready).rejects.toMatchObject({ code: "cancelled" });
    expect(network.aborted).toEqual([]);
  });

  it("disposes a late result when the consumer left during an uninterruptible decode", async () => {
    holdDecode("diag/a");
    const { manager, ledger } = setup([def("diag/a")]);
    const handle = manager.acquire("diag/a", { consumer: "one" });
    await flush();
    expect(handle.progress().stage).toBe("decoding");
    handle.release();
    expect(manager.counters.orphaned).toBe(1);
    decodeGates.get("diag/a")!.release();
    await flush();
    expect(manager.counters.lateResultsDisposed).toBe(1);
    expect(ledger.snapshot().kinds.geometry).toMatchObject({ created: 1, disposed: 1, live: 0 });
    expect(manager.snapshot().entries).toHaveLength(0);
  });

  it("re-attaches a new consumer to an orphaned decode instead of decoding twice", async () => {
    holdDecode("diag/a");
    const { manager } = setup([def("diag/a")]);
    const first = manager.acquire("diag/a", { consumer: "one" });
    await flush();
    first.release();
    const second = manager.acquire("diag/a", { consumer: "two" });
    decodeGates.get("diag/a")!.release();
    await expect(second.ready).resolves.toMatchObject({ id: "diag/a" });
    expect(manager.counters).toMatchObject({ reattached: 1, lateResultsDisposed: 0 });
    expect(network.calls).toHaveLength(1);
  });

  it("releases scene leases with the scene's ResourceScope, also when the scope closed first", async () => {
    const { manager } = setup([def("diag/a")]);
    const scopeLedger = new ResourceLedger();
    const scope = new ResourceScope("scene:test", scopeLedger);
    const controller = new AbortController();
    const assets = manager.forScope(scope, controller.signal, () => "high");
    await assets.load("diag/a");
    expect(manager.snapshot().leases).toBe(1);
    expect(scopeLedger.live("asset-lease")).toBe(1);
    scope.dispose();
    expect(manager.snapshot().leases).toBe(0);
    // Late: a cancelled prepare() that keeps running acquires after its scope was disposed.
    const late = assets.acquire("diag/a");
    expect(late.released).toBe(true);
    expect(scopeLedger.lateRegistrations).toBe(1);
    expect(manager.snapshot().leases).toBe(0);
  });
});

describe("Asset Manager — failure, fallback, retry and GPU generation", () => {
  it("falls back along the registered chain when every attempt of an asset fails", async () => {
    network.routes.set("/a/diag/broken-high.bin", { status: 404 });
    const { manager } = setup([def("diag/safe"), def("diag/broken", { fallback: "diag/safe" })]);
    network.routes.set("/a/diag/broken-high.bin", { status: 404 });
    const handle = manager.acquire("diag/broken", { consumer: "one" });
    await expect(handle.ready).resolves.toMatchObject({ id: "diag/safe" });
    expect(handle.resolvedId()).toBe("diag/safe");
    expect(manager.counters).toMatchObject({ failures: 1, fallbacksUsed: 1 });
    const strict = manager.acquire("diag/broken", { consumer: "two", useFallback: false });
    await expect(strict.ready).rejects.toMatchObject({ code: "http" });
  });

  it("retries a retryable HTTP failure with a bounded number of attempts", async () => {
    const { manager } = setup([def("diag/flaky")]);
    let failures = 1;
    vi.stubGlobal("fetch", (input: string, init?: RequestInit) => {
      if (failures-- > 0) {
        network.calls.push(String(input));
        return Promise.resolve(new Response("busy", { status: 503 }));
      }
      return fakeFetch(input, init);
    });
    await manager.acquire("diag/flaky", { consumer: "one" }).ready;
    expect(network.calls.filter((url) => url.includes("diag/flaky"))).toHaveLength(2);
    network.routes.set("/a/diag/gone-high.bin", { status: 503 });
    const { manager: second } = setup([def("diag/gone")]);
    network.routes.set("/a/diag/gone-high.bin", { status: 503 });
    network.calls.length = 0;
    vi.stubGlobal("fetch", fakeFetch);
    await expect(second.acquire("diag/gone", { consumer: "one" }).ready).rejects.toMatchObject({ code: "http" });
    expect(network.calls).toHaveLength(3); // 1 + 2 retries
  });

  it("rebuilds GPU-only data after a context restoration without a new download", async () => {
    const { manager } = setup([def("diag/gpu-env")]);
    manager.attachRenderer({ name: "fake renderer" });
    const handle = manager.acquire("diag/gpu-env", { consumer: "scene" });
    await handle.ready;
    handle.release();
    manager.contextLost();
    expect(manager.queue.isPaused).toBe(true);
    manager.contextRestored();
    const again = manager.acquire("diag/gpu-env", { consumer: "scene" });
    await again.ready;
    expect(rebuildCalls).toBe(1);
    expect(manager.counters.rebuilds).toBe(1);
    expect(network.calls).toHaveLength(1);
  });
});

describe("Truthful progress", () => {
  it("reports bytes as determinate only with a declared uncoded size, and never 100 % before ready", async () => {
    network.routes.set("/a/diag/known-high.bin", { size: 200, hold: true });
    network.routes.set("/a/diag/coded-high.bin", { size: 200, hold: true, encoding: "gzip" });
    const { manager } = setup([def("diag/known"), def("diag/coded")]);
    const known = new ProgressGroup();
    known.add(manager.acquire("diag/known", { consumer: "p" }));
    await flush();
    let snapshot = known.snapshot();
    expect(snapshot).toMatchObject({ determinate: true, transfer: { loaded: 100, total: 200 }, phase: "transferring" });
    expect(snapshot.fraction).toBeCloseTo(0.5);
    const coded = new ProgressGroup();
    coded.add(manager.acquire("diag/coded", { consumer: "p" }));
    await flush();
    snapshot = coded.snapshot();
    expect(snapshot).toMatchObject({ determinate: false, fraction: null, transfer: { loaded: 100, total: null } });
    holdDecode("diag/known");
    network.holds.get("/a/diag/known-high.bin")!();
    await flush();
    snapshot = known.snapshot();
    expect(snapshot.phase).toBe("processing");
    expect(snapshot.fraction).toBeLessThan(1);
    expect(snapshot.requiredReady).toBe(false);
    decodeGates.get("diag/known")!.release();
    await flush();
    expect(known.snapshot()).toMatchObject({ phase: "ready", fraction: 1, requiredReady: true });
  });

  it("does not let optional assets block required readiness, and counts cache hits as ready", async () => {
    network.routes.set("/a/diag/optional-high.bin", { size: 50, hold: true });
    const { manager } = setup([def("diag/req"), def("diag/optional", { required: false, priority: 4 })]);
    const warm = manager.acquire("diag/req", { consumer: "warm" });
    await warm.ready;
    const group = new ProgressGroup();
    group.add(manager.acquire("diag/req", { consumer: "group" }));
    group.add(manager.acquire("diag/optional", { consumer: "group" }));
    await flush();
    const snapshot = group.snapshot();
    expect(snapshot.requiredReady).toBe(true);
    expect(snapshot.fromCache).toBe(1);
    expect(snapshot.items).toMatchObject({ total: 2, ready: 1, pending: 1 });
  });
});

describe("Variant slot (atomic quality swap)", () => {
  it("keeps the current variant until the new one is ready, then swaps and releases on commit", async () => {
    network.routes.set("/a/diag/m-ultra.bin", { size: 300, hold: true });
    const { manager } = setup([def("diag/m")]);
    const slot = new VariantSlot(manager, "diag/m", { consumer: "slot" });
    await slot.setTier("high");
    expect(slot.value?.variantId).toBe("high");
    const upgrade = slot.setTier("ultra");
    await flush();
    expect(slot.value?.variantId).toBe("high");
    expect(slot.pendingTier).toBe("ultra");
    network.holds.get("/a/diag/m-ultra.bin")!();
    await upgrade;
    expect(slot.value?.variantId).toBe("ultra");
    expect(slot.leaseCount()).toBe(2); // retired high is still held until the view commits
    slot.commit();
    expect(slot.leaseCount()).toBe(1);
    slot.dispose();
    expect(manager.snapshot().leases).toBe(0);
  });

  it("lets the latest tier win during rapid changes and aborts superseded transfers", async () => {
    network.routes.set("/a/diag/m-ultra.bin", { size: 300, hold: true });
    const { manager } = setup([def("diag/m")]);
    const slot = new VariantSlot(manager, "diag/m", { consumer: "slot" });
    await slot.setTier("high");
    void slot.setTier("ultra");
    await flush();
    await slot.setTier("balanced"); // same variant as current ("high" covers balanced)
    await flush();
    expect(slot.value?.variantId).toBe("high");
    expect(slot.stats.superseded).toBe(1);
    expect(network.aborted).toEqual(["/a/diag/m-ultra.bin"]);
    expect(slot.stats.maxCoexisting).toBeLessThanOrEqual(3);
  });
});
