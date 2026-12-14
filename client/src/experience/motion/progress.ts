// Normalized progress (Phase 02.4). One authoritative value in [0, 1] per motion domain
// (a scene's scroll progress, a transition, a hold, a local animation). Consumers subscribe to
// it; they never compute their own competing version. Pure TypeScript, no React state: per-frame
// updates notify subscribers directly.
//
// Invalid input policy: NaN (and non-numbers) are rejected — the value is unchanged, set() returns
// false and `rejected` is incremented. +Infinity / -Infinity and any out-of-range number are
// clamped to 1 / 0.

export type ProgressDirection = -1 | 0 | 1;
export type ProgressListener = (value: number, direction: ProgressDirection) => void;

export const clampProgress = (value: number) => (value <= 0 ? 0 : value >= 1 ? 1 : value);

export class ProgressValue {
  private current: number;
  private dir: ProgressDirection = 0;
  private readonly listeners = new Set<ProgressListener>();
  private suspended = false;
  private changedWhileSuspended = false;
  private disposedFlag = false;
  /** Number of invalid values (NaN, non-numbers) that were rejected. */
  rejected = 0;
  /** Number of notifications delivered (diagnostics). */
  notifications = 0;

  constructor(
    initial = 0,
    readonly label = "progress",
  ) {
    this.current = Number.isNaN(initial) ? 0 : clampProgress(initial);
  }

  get value() {
    return this.current;
  }

  get direction() {
    return this.dir;
  }

  get disposed() {
    return this.disposedFlag;
  }

  get listenerCount() {
    return this.listeners.size;
  }

  /** Set (or seek to) a value. Returns false when the value was rejected or the progress is disposed. */
  set(next: number): boolean {
    if (this.disposedFlag) return false;
    if (typeof next !== "number" || Number.isNaN(next)) {
      this.rejected += 1;
      return false;
    }
    const value = clampProgress(next);
    if (value === this.current) return true;
    this.dir = value > this.current ? 1 : -1;
    this.current = value;
    if (this.suspended) this.changedWhileSuspended = true;
    else this.notify();
    return true;
  }

  /** Alias of set(): progress is position-based, so seeking is setting. */
  seek(value: number) {
    return this.set(value);
  }

  reset() {
    this.set(0);
    this.dir = 0;
  }

  /** While suspended, values still update but subscribers are not notified; resume() notifies once. */
  suspend() {
    this.suspended = true;
  }

  resume() {
    if (!this.suspended) return;
    this.suspended = false;
    if (this.changedWhileSuspended) {
      this.changedWhileSuspended = false;
      this.notify();
    }
  }

  subscribe(listener: ProgressListener, { immediate = false } = {}): () => void {
    if (this.disposedFlag) return () => {};
    this.listeners.add(listener);
    if (immediate) listener(this.current, this.dir);
    return () => {
      this.listeners.delete(listener);
    };
  }

  dispose() {
    this.disposedFlag = true;
    this.listeners.clear();
  }

  private notify() {
    for (const listener of [...this.listeners]) {
      this.notifications += 1;
      listener(this.current, this.dir);
    }
  }
}

/** Linear interpolation helper used by progress consumers. */
export const mix = (from: number, to: number, progress: number) => from + (to - from) * progress;
