// GPU and runtime resource ownership (Phase 02.3).
//
// Ownership model (see GPU-RESOURCE-OWNERSHIP-AND-DISPOSAL.md):
//   - renderer-owned: the WebGLRenderer, its internal caches, the default camera and scene.
//     Released only at final shutdown (RendererRuntime).
//   - scene-owned: everything a scene creates in prepare(), registered with own() on the
//     request's ResourceScope. Disposed exactly once by the Scene Director: on exit, on
//     cancellation, on failure or when a late result is discarded.
//   - shared: created once through SharedResourceRegistry.acquire() and reference counted.
//     A scope holds a lease, never the resource; the resource is disposed when the last lease
//     is released.
//   - declarative: objects created as JSX children (<sphereGeometry />) are disposed by React
//     Three Fiber when they unmount. They are not registered here, so they are never disposed twice.
//   - external: anything a scene did not create (for example a caller's object). Never disposed here.
//
// This module has no three.js dependency: anything with a dispose() method can be owned.

export interface Disposable {
  dispose(): void;
}

export type ResourceKind =
  | "geometry"
  | "material"
  | "texture"
  | "render-target"
  | "object"
  | "listener"
  | "subscription"
  | "timer"
  /** Phase 02.5: a scene's lease on a managed asset (released with the scene's scope). */
  | "asset-lease"
  | "other";

interface KindCounters {
  created: number;
  disposed: number;
}

/** Process-wide counters of owned and shared resources, for diagnostics and leak tests. */
export class ResourceLedger {
  private readonly counters = new Map<ResourceKind, KindCounters>();
  /** Disposal attempts on an already disposed resource that were safely ignored. */
  repeatedDisposals = 0;
  /** Resources registered after their scope was closed (disposed immediately). */
  lateRegistrations = 0;
  /** Errors thrown by dispose() callbacks (collected, never rethrown). */
  disposalErrors = 0;

  recordCreated(kind: ResourceKind) {
    this.entry(kind).created += 1;
  }

  recordDisposed(kind: ResourceKind) {
    this.entry(kind).disposed += 1;
  }

  live(kind?: ResourceKind): number {
    if (kind) {
      const entry = this.counters.get(kind);
      return entry ? entry.created - entry.disposed : 0;
    }
    let total = 0;
    for (const entry of this.counters.values()) total += entry.created - entry.disposed;
    return total;
  }

  snapshot() {
    const kinds: Record<string, KindCounters & { live: number }> = {};
    for (const [kind, entry] of this.counters) kinds[kind] = { ...entry, live: entry.created - entry.disposed };
    return {
      kinds,
      live: this.live(),
      repeatedDisposals: this.repeatedDisposals,
      lateRegistrations: this.lateRegistrations,
      disposalErrors: this.disposalErrors,
    };
  }

  private entry(kind: ResourceKind): KindCounters {
    let entry = this.counters.get(kind);
    if (!entry) {
      entry = { created: 0, disposed: 0 };
      this.counters.set(kind, entry);
    }
    return entry;
  }
}

/** The ledger used by the application. Tests create their own. */
export const resourceLedger = new ResourceLedger();

interface OwnedEntry {
  kind: ResourceKind;
  release: () => void;
  released: boolean;
  /** Leases are not counted: the shared registry counts the shared resource itself. */
  counted: boolean;
}

/**
 * A disposal scope for one scene request. Resources are released in reverse registration order.
 * dispose() is idempotent. After disposal the scope is closed: anything registered later (for
 * example by a cancelled prepare() that kept running) is disposed immediately, so a late
 * allocation can never leak or be transferred to an active scene.
 */
export class ResourceScope {
  private readonly entries: OwnedEntry[] = [];
  private closed = false;

  constructor(
    readonly label: string,
    private readonly ledger: ResourceLedger = resourceLedger,
  ) {}

  get disposed() {
    return this.closed;
  }

  /** Number of resources registered and not yet released. */
  get size() {
    return this.entries.filter((entry) => !entry.released).length;
  }

  /** Take ownership of a disposable resource. Returns it unchanged. */
  own<T extends Disposable>(resource: T, kind: ResourceKind = "other"): T {
    this.track(kind, () => resource.dispose());
    return resource;
  }

  /** Register an arbitrary cleanup (event listener, subscription, timer). */
  onDispose(cleanup: () => void, kind: ResourceKind = "other"): void {
    this.track(kind, cleanup);
  }

  /** Hold a lease on a shared resource; the lease is released with this scope. */
  lease<T extends Disposable>(lease: SharedLease<T>): T {
    this.track("other", () => lease.release(), false);
    return lease.resource;
  }

  dispose(): void {
    if (this.closed) {
      this.ledger.repeatedDisposals += 1;
      return;
    }
    this.closed = true;
    for (let index = this.entries.length - 1; index >= 0; index -= 1) this.releaseEntry(this.entries[index]);
  }

  private track(kind: ResourceKind, release: () => void, counted = true) {
    const entry: OwnedEntry = { kind, release, released: false, counted };
    if (counted) this.ledger.recordCreated(kind);
    if (this.closed) {
      this.ledger.lateRegistrations += 1;
      this.releaseEntry(entry);
      return;
    }
    this.entries.push(entry);
  }

  private releaseEntry(entry: OwnedEntry) {
    if (entry.released) {
      this.ledger.repeatedDisposals += 1;
      return;
    }
    entry.released = true;
    try {
      entry.release();
    } catch {
      this.ledger.disposalErrors += 1;
    }
    if (entry.counted) this.ledger.recordDisposed(entry.kind);
  }
}

export interface SharedLease<T extends Disposable> {
  readonly key: string;
  readonly resource: T;
  /** Idempotent. The resource is disposed when its last lease is released. */
  release(): void;
}

interface SharedEntry {
  resource: Disposable;
  kind: ResourceKind;
  references: number;
}

/**
 * Reference-counted resources shared between scenes (for example a common material).
 * A shared resource is never disposed while any scene still holds a lease.
 */
export class SharedResourceRegistry {
  private readonly entries = new Map<string, SharedEntry>();

  constructor(private readonly ledger: ResourceLedger = resourceLedger) {}

  acquire<T extends Disposable>(key: string, create: () => T, kind: ResourceKind = "other"): SharedLease<T> {
    let entry = this.entries.get(key);
    if (!entry) {
      entry = { resource: create(), kind, references: 0 };
      this.entries.set(key, entry);
      this.ledger.recordCreated(kind);
    }
    entry.references += 1;
    const current = entry;
    let released = false;
    return {
      key,
      resource: current.resource as T,
      release: () => {
        if (released) {
          this.ledger.repeatedDisposals += 1;
          return;
        }
        released = true;
        current.references -= 1;
        if (current.references === 0) {
          this.entries.delete(key);
          try {
            current.resource.dispose();
          } catch {
            this.ledger.disposalErrors += 1;
          }
          this.ledger.recordDisposed(current.kind);
        }
      },
    };
  }

  references(key: string): number {
    return this.entries.get(key)?.references ?? 0;
  }

  get size() {
    return this.entries.size;
  }
}

/** The shared registry used by the application. Tests create their own. */
export const sharedResources = new SharedResourceRegistry();
