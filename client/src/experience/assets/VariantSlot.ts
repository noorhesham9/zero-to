// Atomic variant swap (Phase 02.5). Pure TypeScript.
//
// A slot shows exactly one variant of one asset. Changing the tier requests the new variant while
// the current one stays displayed; when the new one is ready it becomes current in one step and the
// previous lease is retired. Retired leases are released only after the view confirms it renders
// the new variant (commit), so a disposed resource is never drawn. Latest request wins: a pending
// variant that is no longer wanted is released (its transfer is aborted if still possible).
// At most three leases coexist: current, retired (until commit) and pending.

import type { AssetHandle, AssetManager } from "./AssetManager";
import type { AssetId, AssetPriority } from "./contracts";
import type { QualityTier } from "../quality/profiles";

export interface SlotValue<T> {
  variantId: string;
  resolvedId: AssetId;
  value: T;
  tier: QualityTier;
}

export class VariantSlot<T> {
  private current: { handle: AssetHandle<T>; value: SlotValue<T> } | null = null;
  private pending: { handle: AssetHandle<T>; tier: QualityTier; variantId: string } | null = null;
  private retired: AssetHandle<T>[] = [];
  private readonly listeners = new Set<() => void>();
  private disposed = false;
  readonly stats = { requests: 0, swaps: 0, superseded: 0, failures: 0, maxCoexisting: 0, lastError: null as string | null };

  constructor(
    private readonly manager: AssetManager,
    readonly assetId: AssetId,
    private readonly options: { consumer: string; priority?: AssetPriority },
  ) {}

  get value(): SlotValue<T> | null {
    return this.current?.value ?? null;
  }

  get pendingTier(): QualityTier | null {
    return this.pending?.tier ?? null;
  }

  /** Request the variant for `tier`. Resolves when it is current (or was superseded / failed). */
  async setTier(tier: QualityTier): Promise<void> {
    if (this.disposed) return;
    const variantId = this.manager.registry.resolveVariant(this.assetId, tier).id;
    if (this.pending && this.pending.variantId === variantId) return this.settle(this.pending.handle);
    if (this.pending) {
      this.stats.superseded += 1;
      this.pending.handle.release();
      this.pending = null;
    }
    if (this.current && this.current.value.variantId === variantId && this.current.value.resolvedId === this.assetId) return;
    this.stats.requests += 1;
    const handle = this.manager.acquire<T>(this.assetId, { consumer: this.options.consumer, tier, priority: this.options.priority });
    this.pending = { handle, tier, variantId };
    this.measure();
    this.emit();
    return this.settle(handle);
  }

  private async settle(handle: AssetHandle<T>): Promise<void> {
    try {
      const value = await handle.ready;
      if (this.disposed || this.pending?.handle !== handle) return;
      const tier = this.pending.tier;
      this.pending = null;
      if (this.current) this.retired.push(this.current.handle);
      this.current = { handle, value: { variantId: handle.variantId() ?? "", resolvedId: handle.resolvedId() ?? this.assetId, value, tier } };
      this.stats.swaps += 1;
      this.measure();
      this.emit();
    } catch (error) {
      if (this.pending?.handle !== handle) return;
      this.pending = null;
      this.stats.failures += 1;
      this.stats.lastError = error instanceof Error ? error.message : String(error);
      handle.release();
      this.emit();
    }
  }

  /** Resolves when no request is pending any more, however often it was superseded meanwhile. */
  async settled(): Promise<SlotValue<T> | null> {
    while (this.pending && !this.disposed) await this.settle(this.pending.handle);
    return this.value;
  }

  /** The view now renders `variantId`: release every retired lease. */
  commit() {
    for (const handle of this.retired.splice(0)) handle.release();
    this.measure();
  }

  leaseCount() {
    return (this.current ? 1 : 0) + (this.pending ? 1 : 0) + this.retired.length;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.current?.value ?? null;

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.pending?.handle.release();
    this.pending = null;
    this.commit();
    this.current?.handle.release();
    this.current = null;
    this.listeners.clear();
  }

  private measure() {
    this.stats.maxCoexisting = Math.max(this.stats.maxCoexisting, this.leaseCount());
  }

  private emit() {
    for (const listener of [...this.listeners]) listener();
  }
}
