// Asset Manager (Phase 02.5). No three.js import: family loaders are lazy modules (loaders/*),
// so this file runs in Node unit tests with fake loaders.
//
// One ENTRY per canonical key `${id}@${version}#${variant}`. Consumers hold LEASES (handles):
//   acquire → entry.refs + 1 (an in-flight or cached entry is shared: deduplication)
//   release → entry.refs − 1; when it reaches 0:
//       queued / fetching            → the queue task is cancelled and the fetch aborted
//       decoding / preparing         → cannot be interrupted: the entry is ORPHANED; if no consumer
//                                      re-attaches before it settles, the late result is disposed
//       ready, cache policy "retain" → kept, unused, in the LRU cache (budget below)
//       ready, cache policy "release"→ disposed
//   An unused cached entry is evicted when the cache exceeds its entry or byte budget, or on
//   request. An entry with a consumer is NEVER evicted.
//
// GPU resources created by loaders are tracked in the shared ResourceLedger (geometry, material,
// texture, render-target), so the existing leak counters cover assets too. Leases taken through a
// scene's ResourceScope are released when the Scene Director disposes that scope (exit, cancel,
// failure, late result, context loss).
//
// GPU generation: PMREM render targets exist only on the GPU. After a context restoration (or a
// renderer replacement) the generation increases and such entries are REBUILT from their CPU data
// on next use, without a new download. CPU-backed resources (geometry, images, compressed mip data)
// are re-uploaded by three.js itself.

import type { AssetDefinition, AssetFamily, AssetId, AssetPriority, AssetStage, AssetVariant } from "./contracts";
import { AssetLoadError } from "./contracts";
import type { AssetRegistry } from "./AssetRegistry";
import { AssetQueue, type QueueTicket } from "./AssetQueue";
import { fetchBytes, type FetchedBytes, type TransferProgress } from "./fetchWithProgress";
import { resourceLedger, type ResourceKind, type ResourceLedger, type ResourceScope } from "../resources/ResourceScope";
import type { QualityTier } from "../quality/profiles";
import { assetManagerInstanceCounter } from "./loaders/instanceCounter";

export interface Disposable {
  dispose(): void;
}

export interface GpuAccess {
  /** The shared WebGLRenderer, or null while none is attached or its context is lost. */
  current(): unknown;
  generation(): number;
  /** Resolves with the renderer once it is attached and its context is live. Rejects on abort. */
  whenAvailable(signal: AbortSignal): Promise<unknown>;
  /** A renderer-bound service (KTX2 transcoder pool, PMREM generator), disposed with the renderer. */
  service<T extends Disposable>(name: string, create: (renderer: unknown) => T): T;
}

export interface LoaderContext {
  readonly definition: AssetDefinition;
  readonly variant: AssetVariant;
  /** Absolute URL of the variant. */
  readonly url: string;
  readonly signal: AbortSignal;
  /** Transfer with progress accounting for this entry. `url` may be a dependency file. */
  fetch(url: string): Promise<FetchedBytes>;
  /** Enter a stage that cannot be interrupted (worker decode, parse, GPU upload). */
  stage(stage: "decoding" | "preparing"): void;
  throwIfCancelled(): void;
  /** Record a GPU resource owned by this entry (disposed with it, counted in the ledger). */
  track<T extends Disposable>(resource: T, kind: ResourceKind): T;
  /** Dispose and stop tracking a resource early (for example a replaced render target). */
  untrack(resource: Disposable): void;
  readonly gpu: GpuAccess;
  resolveUrl(url: string, base?: string): string;
}

export interface LoadedAssetResult<T = unknown> {
  value: T;
  /** ESTIMATED GPU-side bytes (dimensions × format), not a measurement of driver memory. */
  bytesEstimate: number;
  /** For GPU-only data: the generation it was built in. */
  gpuGeneration?: number;
  /** Rebuild GPU-only data from retained CPU data after a generation change. */
  rebuild?: (context: LoaderContext) => Promise<void>;
  /** Extra cleanup that is not a tracked resource (ImageBitmap.close, ...). Idempotent. */
  dispose?: () => void;
  /** Free-form facts for diagnostics (transcoded format, triangle count, ...). */
  facts?: Record<string, unknown>;
}

export type FamilyLoader = (context: LoaderContext) => Promise<LoadedAssetResult>;
export type LoaderModules = Record<AssetFamily, () => Promise<FamilyLoader>>;

export interface AcquireOptions {
  /** Diagnostic label of the consumer (scene id, lab control, ...). */
  consumer: string;
  /** Quality tier used to pick the variant. */
  tier?: QualityTier;
  /** Overrides the definition's priority (only to make it more urgent). */
  priority?: AssetPriority;
  /** Try the definition's fallback chain when every attempt fails (default true). */
  useFallback?: boolean;
  /** Overrides the manager's waiting limits for this lease. */
  timeout?: Partial<AssetTimeouts>;
}

/**
 * Waiting limits of ONE lease (Phase 02.6): a consumer never waits forever for a request that does not
 * settle. When a limit passes, only this lease gives up; the shared loading work continues while any
 * other consumer holds it and is cancelled, like after any release, when the last one leaves.
 * Not counted: time while no renderer is available, while the queue is paused (context loss) and while
 * the page is suspended. Waiting in the queue and downloading the loader code (which reports no
 * progress) count only towards `totalMs`.
 */
export interface AssetTimeouts {
  /** Without any progress (bytes received or stage reached). */
  stallMs: number;
  /** Altogether, for one asset of the fallback chain. */
  totalMs: number;
}
export const DEFAULT_ASSET_TIMEOUTS: Readonly<AssetTimeouts> = Object.freeze({ stallMs: 20_000, totalMs: 90_000 });

export interface AssetHandleProgress {
  stage: AssetStage;
  transfer: { loaded: number; total: number | null };
  fromCache: boolean;
  required: boolean;
}

export interface AssetHandle<T = unknown> {
  readonly id: AssetId;
  readonly consumer: string;
  /** Resolves once the asset (or a fallback) is completely ready. */
  readonly ready: Promise<T>;
  /** Asset id actually delivered (differs from `id` when a fallback was used). */
  resolvedId(): AssetId | null;
  variantId(): string | null;
  progress(): AssetHandleProgress;
  facts(): Record<string, unknown>;
  /** Idempotent. */
  release(): void;
  readonly released: boolean;
}

export interface AssetManagerOptions {
  registry: AssetRegistry;
  loaders: LoaderModules;
  ledger?: ResourceLedger;
  queue?: AssetQueue;
  cache?: { maxEntries?: number; maxBytes?: number };
  resolveUrl?: (url: string, base?: string) => string;
  retries?: number;
  retryDelayMs?: number;
  timeouts?: Partial<AssetTimeouts>;
}

interface Entry {
  key: string;
  definition: AssetDefinition;
  variant: AssetVariant;
  stage: AssetStage;
  /** Increases whenever the load visibly advances (bytes, stage, renderer available). */
  activity: number;
  /** Loader steps waiting for a renderer: not a stalled request. */
  gpuWaits: number;
  /** The family loader is there: from now on a load without progress is a stalled load. */
  loaderReady: boolean;
  refs: number;
  consumers: Map<string, number>;
  promise: Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
  ticket: QueueTicket | null;
  abortable: boolean;
  cancelled: boolean;
  orphaned: boolean;
  result: LoadedAssetResult | null;
  error: AssetLoadError | null;
  tracked: Array<{ resource: Disposable; kind: ResourceKind; released: boolean }>;
  transfers: Map<string, TransferProgress>;
  bytes: number;
  lastUsed: number;
  rebuilding: Promise<unknown> | null;
  disposed: boolean;
  /** Everything tracked was released; later resources are disposed at once. */
  closed: boolean;
  controller: AbortController | null;
}

const noop = () => {};

const defaultResolveUrl = (url: string, base?: string) => {
  const origin = base ?? (typeof document !== "undefined" ? document.baseURI : "http://localhost/");
  return new URL(url, origin).href;
};

function toLoadError(error: unknown, assetId: AssetId, url: string): AssetLoadError {
  if (error instanceof AssetLoadError) return error;
  if (error instanceof DOMException && error.name === "AbortError") return new AssetLoadError("cancelled", `Loading ${assetId} was cancelled`, { assetId, url });
  return new AssetLoadError("decode", `Could not decode ${assetId}: ${error instanceof Error ? error.message : String(error)}`, { assetId, url });
}

/** Tracked kinds that three.js mirrors on the GPU with a per-context "dispose" listener. */
const GPU_KINDS: ReadonlySet<ResourceKind> = new Set<ResourceKind>(["geometry", "material", "texture", "render-target"]);

export class AssetManager {
  readonly registry: AssetRegistry;
  readonly queue: AssetQueue;
  private readonly ledger: ResourceLedger;
  private readonly loaders: LoaderModules;
  private readonly loaderCache = new Map<AssetFamily, Promise<FamilyLoader>>();
  private readonly entries = new Map<string, Entry>();
  private readonly listeners = new Set<() => void>();
  private notifyScheduled = false;
  private readonly resolveUrl: (url: string, base?: string) => string;
  private readonly retries: number;
  private readonly retryDelayMs: number;
  private timeouts: AssetTimeouts;
  private clock = 0;
  budget: { maxEntries: number; maxBytes: number };

  // GPU access (attached by the renderer runtime).
  private renderer: unknown = null;
  private contextLive = false;
  private gpuGeneration = 0;
  private readonly services = new Map<string, Disposable>();
  private gpuWaiters = new Set<{ resolve: (renderer: unknown) => void; reject: (error: unknown) => void; signal: AbortSignal; onAbort: () => void }>();

  readonly counters = {
    requests: 0,
    deduplicated: 0,
    cacheHits: 0,
    cancelledQueued: 0,
    cancelledTransfers: 0,
    timeouts: 0,
    orphaned: 0,
    reattached: 0,
    lateResultsDisposed: 0,
    evictions: 0,
    failures: 0,
    fallbacksUsed: 0,
    rebuilds: 0,
    entriesCreated: 0,
    entriesDisposed: 0,
  };

  constructor(options: AssetManagerOptions) {
    this.registry = options.registry;
    this.loaders = options.loaders;
    this.ledger = options.ledger ?? resourceLedger;
    this.queue = options.queue ?? new AssetQueue({ concurrency: 4 });
    this.budget = { maxEntries: options.cache?.maxEntries ?? 24, maxBytes: options.cache?.maxBytes ?? 96 * 1024 * 1024 };
    this.resolveUrl = options.resolveUrl ?? defaultResolveUrl;
    this.retries = options.retries ?? 2;
    this.retryDelayMs = options.retryDelayMs ?? 250;
    this.timeouts = { ...DEFAULT_ASSET_TIMEOUTS, ...options.timeouts };
  }

  /** Changes the waiting limits of leases acquired from now on. */
  setTimeouts(timeouts: Partial<AssetTimeouts>) {
    this.timeouts = { ...this.timeouts, ...timeouts };
  }

  // ---- acquisition ----------------------------------------------------------------------------

  acquire<T = unknown>(id: AssetId, options: AcquireOptions): AssetHandle<T> {
    this.counters.requests += 1;
    const chain = options.useFallback === false ? [id] : this.registry.fallbackChain(id);
    const tier = options.tier ?? "high";
    let entry: Entry | null = null;
    let released = false;
    /** The lease on `entry` was already given back (final timeout). */
    let detached = false;
    const limits: AssetTimeouts = { ...this.timeouts, ...options.timeout };
    let chainIndex = 0;
    let fromCache = false;
    const required = this.registry.resolve(id).required;

    const attach = (assetId: AssetId) => {
      const result = this.attach(assetId, tier, options);
      entry = result.entry;
      fromCache = result.fromCache;
    };
    attach(chain[0]);

    const ready = (async () => {
      for (;;) {
        const current = entry!;
        const deadline = this.deadline(current, limits, () => released);
        try {
          const value = await Promise.race([this.whenUsable(current), deadline.expired]);
          if (released) throw new AssetLoadError("cancelled", `Lease on ${id} was released`, { assetId: id });
          return value as T;
        } catch (error) {
          const loadError = toLoadError(error, current.definition.id, current.variant.url);
          if (released || loadError.code === "cancelled" || chainIndex + 1 >= chain.length) {
            if (loadError.code === "timeout" && !released) {
              // Nothing is waited for any more: let a stalled transfer stop now, not at release().
              detached = true;
              this.detach(current, options.consumer);
            }
            throw loadError;
          }
          // Fall back: drop the failed lease, take the next asset in the chain.
          this.detach(current, options.consumer);
          chainIndex += 1;
          this.counters.fallbacksUsed += 1;
          attach(chain[chainIndex]);
        } finally {
          deadline.stop();
        }
      }
    })();
    ready.catch(noop);

    return {
      id,
      consumer: options.consumer,
      ready,
      get released() {
        return released;
      },
      resolvedId: () => (entry && entry.stage === "ready" ? entry.definition.id : null),
      variantId: () => entry?.variant.id ?? null,
      facts: () => ({ ...(entry?.result?.facts ?? {}) }),
      progress: () => {
        const current = entry!;
        return { stage: detached ? "failed" : current.stage, transfer: this.transferOf(current), fromCache, required };
      },
      release: () => {
        if (released) return;
        released = true;
        if (entry && !detached) this.detach(entry, options.consumer);
      },
    };
  }

  /** Rejects when the lease has waited longer than its limits allow (see AssetTimeouts). */
  private deadline(entry: Entry, limits: AssetTimeouts, isReleased: () => boolean) {
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = () => clearInterval(timer);
    const expired = new Promise<never>((_, reject) => {
      if (entry.stage === "ready") return;
      const step = Math.min(1000, Math.max(20, limits.stallMs / 10));
      let last = performance.now();
      let seen = entry.activity;
      let idle = 0;
      let total = 0;
      timer = setInterval(() => {
        const now = performance.now();
        // A late tick (system sleep, throttled tab) counts as two steps at most.
        const elapsed = Math.min(now - last, 2 * step);
        last = now;
        if (isReleased()) return stop();
        if (entry.gpuWaits > 0 || this.queue.isPaused) {
          idle = 0;
          return;
        }
        total += elapsed;
        idle = entry.stage === "queued" || !entry.loaderReady || entry.activity !== seen ? 0 : idle + elapsed;
        seen = entry.activity;
        if (idle < limits.stallMs && total < limits.totalMs) return;
        stop();
        this.counters.timeouts += 1;
        const reason = idle >= limits.stallMs ? `made no progress for ${Math.round(limits.stallMs)} ms` : `was not ready after ${Math.round(limits.totalMs)} ms`;
        reject(new AssetLoadError("timeout", `${entry.definition.id} ${reason}`, { assetId: entry.definition.id, url: entry.variant.url, retryable: true }));
      }, step);
    });
    expired.catch(noop);
    return { expired, stop };
  }

  /** Scene-facing access: every lease is released when the scene's ResourceScope is disposed. */
  forScope(scope: ResourceScope, signal: AbortSignal, tier: () => QualityTier): SceneAssets {
    return {
      tier,
      acquire: <T,>(id: AssetId, options?: Partial<AcquireOptions>) => {
        const handle = this.acquire<T>(id, { consumer: options?.consumer ?? scope.label, tier: options?.tier ?? tier(), priority: options?.priority, useFallback: options?.useFallback, timeout: options?.timeout });
        scope.onDispose(() => handle.release(), "asset-lease");
        return handle;
      },
      load: async <T,>(id: AssetId, options?: Partial<AcquireOptions>) => {
        if (signal.aborted) throw new AssetLoadError("cancelled", `Scene request for ${id} was cancelled`, { assetId: id });
        const handle = this.acquire<T>(id, { consumer: options?.consumer ?? scope.label, tier: options?.tier ?? tier(), priority: options?.priority, useFallback: options?.useFallback, timeout: options?.timeout });
        scope.onDispose(() => handle.release(), "asset-lease");
        return handle.ready;
      },
    };
  }

  private key(definition: AssetDefinition, variant: AssetVariant) {
    return `${definition.id}@${definition.version}#${variant.id}`;
  }

  private attach(id: AssetId, tier: QualityTier, options: AcquireOptions): { entry: Entry; fromCache: boolean } {
    const definition = this.registry.resolve(id);
    const variant = this.registry.resolveVariant(id, tier);
    const key = this.key(definition, variant);
    let entry = this.entries.get(key);
    let fromCache = false;
    if (entry) {
      if (entry.stage === "ready") {
        this.counters.cacheHits += 1;
        fromCache = true;
      } else this.counters.deduplicated += 1;
      if (entry.orphaned) {
        entry.orphaned = false;
        this.counters.reattached += 1;
      }
      const priority = options.priority ?? definition.priority;
      entry.ticket?.promote(priority);
    } else {
      entry = this.createEntry(key, definition, variant, options.priority ?? definition.priority);
    }
    entry.refs += 1;
    entry.consumers.set(options.consumer, (entry.consumers.get(options.consumer) ?? 0) + 1);
    entry.lastUsed = ++this.clock;
    this.notify();
    return { entry, fromCache };
  }

  private detach(entry: Entry, consumer: string) {
    if (entry.refs <= 0) return;
    entry.refs -= 1;
    const count = (entry.consumers.get(consumer) ?? 1) - 1;
    if (count <= 0) entry.consumers.delete(consumer);
    else entry.consumers.set(consumer, count);
    entry.lastUsed = ++this.clock;
    if (entry.refs === 0) this.unused(entry);
    this.notify();
  }

  /** The last consumer left. */
  private unused(entry: Entry) {
    switch (entry.stage) {
      case "queued":
      case "fetching":
        if (entry.abortable) {
          entry.cancelled = true;
          this.forget(entry);
          if (entry.stage === "queued") this.counters.cancelledQueued += 1;
          else this.counters.cancelledTransfers += 1;
          entry.ticket?.cancel();
          entry.controller?.abort();
          entry.stage = "cancelled";
          entry.reject(new AssetLoadError("cancelled", `Loading ${entry.definition.id} was cancelled`, { assetId: entry.definition.id }));
          return;
        }
        entry.orphaned = true;
        this.counters.orphaned += 1;
        return;
      case "decoding":
      case "preparing":
        entry.orphaned = true;
        this.counters.orphaned += 1;
        return;
      case "ready":
        if (entry.definition.cache === "release") this.disposeEntry(entry);
        else this.enforceBudget();
        return;
      default:
        this.forget(entry);
    }
  }

  /** Removes the entry from the cache index, but never a newer entry that has taken its key meanwhile. */
  private forget(entry: Entry) {
    if (this.entries.get(entry.key) === entry) this.entries.delete(entry.key);
  }

  private createEntry(key: string, definition: AssetDefinition, variant: AssetVariant, priority: AssetPriority): Entry {
    let resolve!: (value: unknown) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<unknown>((done, fail) => {
      resolve = done;
      reject = fail;
    });
    promise.catch(noop);
    const entry: Entry = {
      key,
      definition,
      variant,
      stage: "queued",
      activity: 0,
      gpuWaits: 0,
      loaderReady: false,
      refs: 0,
      consumers: new Map(),
      promise,
      resolve,
      reject,
      ticket: null,
      abortable: true,
      cancelled: false,
      orphaned: false,
      result: null,
      error: null,
      tracked: [],
      transfers: new Map(),
      bytes: 0,
      lastUsed: this.clock,
      rebuilding: null,
      disposed: false,
      closed: false,
      controller: null,
    };
    this.entries.set(key, entry);
    this.counters.entriesCreated += 1;
    entry.ticket = this.queue.schedule(key, priority, (signal) => this.run(entry, signal));
    return entry;
  }

  private async run(entry: Entry, signal: AbortSignal) {
    if (entry.cancelled) return;
    entry.controller = new AbortController();
    const abort = () => entry.controller?.abort();
    signal.addEventListener("abort", abort, { once: true });
    entry.stage = "fetching";
    this.notify();
    const url = this.resolveUrl(entry.variant.url);
    try {
      const loader = await this.loaderFor(entry.definition.family);
      entry.loaderReady = true;
      const context = this.context(entry, url, entry.controller.signal);
      context.throwIfCancelled();
      const result = await loader(context);
      if (entry.cancelled || (entry.orphaned && entry.refs === 0)) {
        entry.result = result;
        this.counters.lateResultsDisposed += 1;
        entry.stage = "cancelled";
        this.disposeEntry(entry);
        entry.reject(new AssetLoadError("cancelled", `Late result of ${entry.definition.id} discarded`, { assetId: entry.definition.id }));
        return;
      }
      entry.result = result;
      entry.bytes = result.bytesEstimate;
      entry.stage = "ready";
      entry.abortable = false;
      entry.resolve(result.value);
      this.notify();
      this.enforceBudget();
    } catch (error) {
      const loadError = toLoadError(error, entry.definition.id, url);
      this.releaseTracked(entry);
      if (entry.cancelled || loadError.code === "cancelled" || (entry.orphaned && entry.refs === 0)) {
        entry.stage = "cancelled";
        this.forget(entry);
        entry.reject(loadError.code === "cancelled" ? loadError : new AssetLoadError("cancelled", loadError.message, loadError.detail));
      } else {
        this.counters.failures += 1;
        entry.stage = "failed";
        entry.error = loadError;
        // Failures are not cached: the next acquire tries again.
        this.forget(entry);
        entry.reject(loadError);
      }
      this.notify();
    } finally {
      signal.removeEventListener("abort", abort);
    }
  }

  /** Ready value, rebuilding GPU-only data first when its generation is stale. */
  private whenUsable(entry: Entry): Promise<unknown> {
    return entry.promise.then((value) => {
      const result = entry.result;
      if (!result || result.gpuGeneration === undefined || result.gpuGeneration === this.gpuGeneration || !result.rebuild) return value;
      if (!entry.rebuilding) {
        entry.stage = "preparing";
        this.notify();
        const controller = new AbortController();
        entry.rebuilding = result
          .rebuild(this.context(entry, this.resolveUrl(entry.variant.url), controller.signal))
          .then(() => {
            this.counters.rebuilds += 1;
            entry.stage = "ready";
            entry.bytes = result.bytesEstimate;
            entry.rebuilding = null;
            this.notify();
            return result.value;
          })
          .catch((error) => {
            entry.rebuilding = null;
            entry.stage = "ready";
            throw toLoadError(error, entry.definition.id, entry.variant.url);
          });
      }
      return entry.rebuilding;
    });
  }

  private context(entry: Entry, url: string, signal: AbortSignal): LoaderContext {
    const throwIfCancelled = () => {
      if (signal.aborted || entry.cancelled) throw new AssetLoadError("cancelled", `Loading ${entry.definition.id} was cancelled`, { assetId: entry.definition.id });
    };
    return {
      definition: entry.definition,
      variant: entry.variant,
      url,
      signal,
      throwIfCancelled,
      resolveUrl: (target, base) => this.resolveUrl(target, base ?? url),
      fetch: async (target) => {
        throwIfCancelled();
        entry.stage = "fetching";
        entry.activity += 1;
        entry.abortable = true;
        this.notify();
        const result = await fetchBytes(target, {
          signal,
          assetId: entry.definition.id,
          retries: this.retries,
          retryDelayMs: this.retryDelayMs,
          onProgress: (progress) => {
            entry.transfers.set(target, progress);
            entry.activity += 1;
            this.notify();
          },
        });
        throwIfCancelled();
        return result;
      },
      stage: (stage) => {
        entry.stage = stage;
        entry.activity += 1;
        entry.abortable = false;
        this.notify();
      },
      track: (resource, kind) => {
        if (entry.closed) {
          // A parallel part finished after the load had ended: nobody will own this resource.
          resource.dispose();
          return resource;
        }
        entry.tracked.push({ resource, kind, released: false });
        this.ledger.recordCreated(kind);
        return resource;
      },
      untrack: (resource) => {
        const item = entry.tracked.find((candidate) => candidate.resource === resource && !candidate.released);
        if (!item) return;
        this.releaseItem(item);
        entry.tracked.splice(entry.tracked.indexOf(item), 1);
      },
      gpu: {
        ...this.gpuAccess,
        whenAvailable: async (waitSignal) => {
          entry.gpuWaits += 1;
          try {
            return await this.gpuAccess.whenAvailable(waitSignal);
          } finally {
            entry.gpuWaits -= 1;
            entry.activity += 1;
          }
        },
      },
    };
  }

  private loaderFor(family: AssetFamily): Promise<FamilyLoader> {
    let loader = this.loaderCache.get(family);
    if (!loader) {
      loader = this.loaders[family]();
      loader.catch(() => this.loaderCache.delete(family));
      this.loaderCache.set(family, loader);
    }
    return loader;
  }

  // ---- cache and disposal ---------------------------------------------------------------------

  private releaseItem(item: Entry["tracked"][number]) {
    if (item.released) {
      this.ledger.repeatedDisposals += 1;
      return;
    }
    item.released = true;
    try {
      item.resource.dispose();
    } catch {
      this.ledger.disposalErrors += 1;
    }
    this.ledger.recordDisposed(item.kind);
  }

  private releaseTracked(entry: Entry) {
    entry.closed = true;
    for (let index = entry.tracked.length - 1; index >= 0; index -= 1) this.releaseItem(entry.tracked[index]);
    entry.tracked = [];
  }

  private disposeEntry(entry: Entry) {
    if (entry.disposed) {
      this.ledger.repeatedDisposals += 1;
      return;
    }
    entry.disposed = true;
    this.releaseTracked(entry);
    try {
      entry.result?.dispose?.();
    } catch {
      this.ledger.disposalErrors += 1;
    }
    this.forget(entry);
    this.counters.entriesDisposed += 1;
    this.notify();
  }

  private retainedUnused() {
    return [...this.entries.values()].filter((entry) => entry.stage === "ready" && entry.refs === 0).sort((a, b) => a.lastUsed - b.lastUsed);
  }

  private cachedBytes() {
    let bytes = 0;
    for (const entry of this.entries.values()) if (entry.stage === "ready") bytes += entry.bytes;
    return bytes;
  }

  /** Evict least-recently-used UNUSED entries until both budgets hold (active entries are never evicted). */
  enforceBudget() {
    const unused = this.retainedUnused();
    let bytes = this.cachedBytes();
    let count = unused.length;
    for (const entry of unused) {
      if (count <= this.budget.maxEntries && bytes <= this.budget.maxBytes) break;
      bytes -= entry.bytes;
      count -= 1;
      this.counters.evictions += 1;
      this.disposeEntry(entry);
    }
  }

  setBudget(budget: Partial<AssetManager["budget"]>) {
    this.budget = { ...this.budget, ...budget };
    this.enforceBudget();
  }

  /** Evict unused entries (all, or those of one asset). Returns the number evicted. */
  evictUnused(id?: AssetId): number {
    let evicted = 0;
    for (const entry of this.retainedUnused()) {
      if (id && entry.definition.id !== id) continue;
      this.counters.evictions += 1;
      this.disposeEntry(entry);
      evicted += 1;
    }
    return evicted;
  }

  // ---- GPU attachment -------------------------------------------------------------------------

  private readonly gpuAccess: GpuAccess = {
    current: () => (this.contextLive ? this.renderer : null),
    generation: () => this.gpuGeneration,
    whenAvailable: (signal) => {
      if (this.contextLive && this.renderer) return Promise.resolve(this.renderer);
      return new Promise((resolve, reject) => {
        if (signal.aborted) return reject(new DOMException("Aborted", "AbortError"));
        const waiter = {
          resolve,
          reject,
          signal,
          onAbort: () => {
            this.gpuWaiters.delete(waiter);
            reject(new DOMException("Aborted", "AbortError"));
          },
        };
        signal.addEventListener("abort", waiter.onAbort, { once: true });
        this.gpuWaiters.add(waiter);
      });
    },
    service: <T extends Disposable>(name: string, create: (renderer: unknown) => T): T => {
      if (!this.renderer) throw new AssetLoadError("gpu-unavailable", `No renderer for service ${name}`);
      let service = this.services.get(name) as T | undefined;
      if (!service) {
        service = create(this.renderer);
        this.services.set(name, service);
      }
      return service;
    },
  };

  get gpu(): GpuAccess {
    return this.gpuAccess;
  }

  /** Called by the renderer runtime once its renderer exists. */
  attachRenderer(renderer: unknown) {
    if (this.renderer !== renderer) {
      this.disposeServices();
      this.gpuGeneration += 1;
    }
    this.renderer = renderer;
    this.contextLive = true;
    this.queue.resume();
    this.flushGpuWaiters();
    this.notify();
  }

  /** Context lost: no new asset task starts and GPU stages wait (transfers in progress continue). */
  contextLost() {
    this.contextLive = false;
    this.queue.pause();
    this.releaseGpuSide();
    this.notify();
  }

  /**
   * Phase 02.6 (Gate D). Cached assets outlive a context loss with their CPU data. three.js attaches
   * one "dispose" listener per context to each geometry, texture and material it has uploaded; the
   * listeners of the dead context would stay and, at the next real disposal, delete that context's
   * buffers on the restored one (INVALID_OPERATION: object does not belong to this context) and keep
   * its bookkeeping alive. Dispatching dispose() NOW, while the context is lost, detaches them (GL
   * deletes are no-ops on a lost context). Ownership and CPU data are untouched: three.js uploads the
   * asset again on its next use, and the ledger still counts exactly one disposal per resource.
   */
  private releaseGpuSide() {
    for (const entry of this.entries.values()) {
      for (const item of entry.tracked) {
        if (item.released || !GPU_KINDS.has(item.kind)) continue;
        try {
          item.resource.dispose();
        } catch {
          this.ledger.disposalErrors += 1;
        }
      }
    }
  }

  /** Context restored: GPU-only results become stale (rebuilt on next use). */
  contextRestored() {
    this.gpuGeneration += 1;
    this.contextLive = true;
    this.queue.resume();
    this.flushGpuWaiters();
    this.notify();
  }

  /** Renderer shut down: renderer-bound services are disposed; GPU-only data becomes stale. */
  detachRenderer(renderer: unknown) {
    if (this.renderer !== renderer) return;
    this.disposeServices();
    this.renderer = null;
    this.contextLive = false;
    this.gpuGeneration += 1;
    this.notify();
  }

  private flushGpuWaiters() {
    for (const waiter of [...this.gpuWaiters]) {
      this.gpuWaiters.delete(waiter);
      waiter.signal.removeEventListener("abort", waiter.onAbort);
      waiter.resolve(this.renderer);
    }
  }

  private disposeServices() {
    for (const service of this.services.values()) {
      try {
        service.dispose();
      } catch {
        this.ledger.disposalErrors += 1;
      }
    }
    this.services.clear();
  }

  // ---- observation ----------------------------------------------------------------------------

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private notify() {
    if (this.notifyScheduled) return;
    this.notifyScheduled = true;
    queueMicrotask(() => {
      this.notifyScheduled = false;
      for (const listener of [...this.listeners]) listener();
    });
  }

  private transferOf(entry: Entry): { loaded: number; total: number | null } {
    let loaded = 0;
    let total: number | null = 0;
    for (const progress of entry.transfers.values()) {
      loaded += progress.loaded;
      total = total === null || progress.total === null ? null : total + progress.total;
    }
    if (entry.transfers.size === 0) total = entry.stage === "ready" ? 0 : null;
    return { loaded, total };
  }

  snapshot() {
    const entries = [...this.entries.values()].map((entry) => ({
      key: entry.key,
      id: entry.definition.id,
      variant: entry.variant.id,
      family: entry.definition.family,
      stage: entry.stage,
      refs: entry.refs,
      consumers: Object.fromEntries(entry.consumers),
      orphaned: entry.orphaned,
      bytesEstimate: entry.bytes,
      transfer: this.transferOf(entry),
      tracked: entry.tracked.filter((item) => !item.released).length,
      gpuGeneration: entry.result?.gpuGeneration ?? null,
      facts: entry.result?.facts ?? {},
    }));
    const unused = this.retainedUnused();
    return {
      entries,
      counters: { ...this.counters },
      cache: {
        entries: entries.length,
        ready: entries.filter((entry) => entry.stage === "ready").length,
        retainedUnused: unused.length,
        bytesEstimate: this.cachedBytes(),
        maxEntries: this.budget.maxEntries,
        maxBytes: this.budget.maxBytes,
        overBudget: this.cachedBytes() > this.budget.maxBytes,
      },
      leases: entries.reduce((sum, entry) => sum + entry.refs, 0),
      instances: { ...assetManagerInstanceCounter, live: assetManagerInstanceCounter.created - assetManagerInstanceCounter.disposed },
      queue: this.queue.snapshot(),
      gpu: { attached: this.renderer !== null, contextLive: this.contextLive, generation: this.gpuGeneration, services: [...this.services.keys()] },
    };
  }
}

export interface SceneAssets {
  tier: () => QualityTier;
  /** Lease bound to the scene's ResourceScope (also releasable early). */
  acquire<T = unknown>(id: AssetId, options?: Partial<AcquireOptions>): AssetHandle<T>;
  /** Shortcut: acquire and wait until ready. */
  load<T = unknown>(id: AssetId, options?: Partial<AcquireOptions>): Promise<T>;
}
