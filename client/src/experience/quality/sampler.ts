// Frame-time sampler (Phase 02.5). Pure TypeScript, clock injected.
//
// Fed by the renderer's ONE frame loop (React Three Fiber useFrame), and only while that loop runs
// continuously: a demand-rendered static scene produces no samples, so it can never be mistaken for
// a slow device. Samples are discarded during warm-up after every reset (shader compilation, uploads)
// and across gaps (an interval above maxGapMs means the loop was not continuous). The renderer resets
// the sampler on visibility changes, context loss and restoration, resizes and quality changes.
//
// A window is valid when its accepted intervals cover at least `minCoverage` of the window AND it
// holds at least `minSamples` intervals. Validity is time-based on purpose: a device rendering at
// 5 fps produces only ~10 intervals in 2 s, and it is exactly the device that must be able to
// downgrade (a sample-count rule such as "40 frames in 2 s" would make anything under 20 fps
// unmeasurable). Intervals up to maxGapMs (1 s) are real, slow frames; longer ones are pauses.

export interface FrameWindow {
  valid: boolean;
  samples: number;
  p50: number;
  p90: number;
  mean: number;
  at: number;
  synthetic: boolean;
}

export interface SamplerOptions {
  windowMs?: number;
  minSamples?: number;
  /** Fraction of windowMs the accepted intervals must cover for a valid window. */
  minCoverage?: number;
  warmupFrames?: number;
  maxGapMs?: number;
  emitEveryMs?: number;
}

const percentile = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];

export class FrameSampler {
  private intervals: Array<{ at: number; ms: number; synthetic: boolean }> = [];
  private last: number | null = null;
  private warmup = 0;
  private lastEmit = 0;
  private readonly listeners = new Set<(window: FrameWindow) => void>();
  readonly options: Required<SamplerOptions>;
  readonly stats = { frames: 0, accepted: 0, discardedWarmup: 0, discardedGaps: 0, windows: 0, resets: {} as Record<string, number> };
  lastWindow: FrameWindow | null = null;
  /** Diagnostics only: ignore real frames while synthetic samples are injected (labelled synthetic). */
  syntheticOnly = false;

  constructor(options: SamplerOptions = {}) {
    this.options = { windowMs: 2000, minSamples: 5, minCoverage: 0.6, warmupFrames: 12, maxGapMs: 1000, emitEveryMs: 500, ...options };
    this.warmup = this.options.warmupFrames;
  }

  onWindow(listener: (window: FrameWindow) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** One rendered frame at `now` (milliseconds). */
  frame(now: number, synthetic = false) {
    if (this.syntheticOnly && !synthetic) return;
    this.stats.frames += 1;
    const previous = this.last;
    this.last = now;
    if (previous === null) return;
    const ms = now - previous;
    if (ms > this.options.maxGapMs || ms <= 0) {
      this.stats.discardedGaps += 1;
      this.intervals = [];
      this.warmup = this.options.warmupFrames;
      return;
    }
    if (this.warmup > 0) {
      this.warmup -= 1;
      this.stats.discardedWarmup += 1;
      return;
    }
    this.stats.accepted += 1;
    this.intervals.push({ at: now, ms, synthetic });
    const cutoff = now - this.options.windowMs;
    while (this.intervals.length > 0 && this.intervals[0].at < cutoff) this.intervals.shift();
    if (now - this.lastEmit >= this.options.emitEveryMs) {
      this.lastEmit = now;
      this.emit(now);
    }
  }

  reset(reason: string) {
    this.stats.resets[reason] = (this.stats.resets[reason] ?? 0) + 1;
    this.intervals = [];
    this.last = null;
    this.warmup = this.options.warmupFrames;
    this.lastWindow = null;
  }

  private emit(now: number) {
    const sorted = this.intervals.map((item) => item.ms).sort((a, b) => a - b);
    const covered = sorted.reduce((sum, value) => sum + value, 0);
    const valid = sorted.length >= this.options.minSamples && covered >= this.options.windowMs * this.options.minCoverage;
    const window: FrameWindow = {
      valid,
      samples: sorted.length,
      p50: sorted.length ? percentile(sorted, 0.5) : 0,
      p90: sorted.length ? percentile(sorted, 0.9) : 0,
      mean: sorted.length ? covered / sorted.length : 0,
      at: now,
      synthetic: this.intervals.some((item) => item.synthetic),
    };
    this.stats.windows += 1;
    this.lastWindow = window;
    for (const listener of [...this.listeners]) listener(window);
  }
}
