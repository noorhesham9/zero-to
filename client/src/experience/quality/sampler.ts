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
// unmeasurable). One interval above maxGapMs (1 s) is an interruption and restarts the warm-up.
//
// Extreme slowness (Phase 02.6). A RUN of at least `slowRunFrames` consecutive intervals above
// `slowFrameMs` that lasts `slowRunMs` is sustained slow rendering, also when each frame takes more than
// a second: it is measured, it ends the warm-up (3 s are far longer than 12 ordinary frames) and its
// window keeps the last frames of the run instead of two seconds. What can never form a run: a single
// stall or a system sleep (one interval), an interval above `maxFrameMs`, idle or sparse demand rendering
// (pause() after every such frame), and a hidden page, context loss, resize or quality change (reset()).
//
// Phase 02.6 additions:
//   - Active demand rendering (Gate B). Frames of a demand-rendered scene are sampled only while the
//     motion clock requests a render on consecutive ticks ("active-demand"): the renderer is then as
//     busy as in continuous mode, so the interval between frames is a real frame time, also when the
//     GPU is slow. A frame that was not part of such a stream calls pause(): the idle time before the
//     next frame is never a sample, so sparse or deliberately low-cadence updates cannot look slow.
//   - Display cadence (Gate A). `cadenceMs` estimates the display refresh interval: seeded once by a
//     bounded requestAnimationFrame probe and only ever LOWERED by sustained observed cadence (median
//     of a window with at least `cadenceMinSamples` intervals). Errors are biased high (a busy page);
//     the controller never relaxes a budget with it. Clamped to 24–250 Hz.
//   - CPU-side render cost. The renderer reports the CPU time of each draw call (render submission,
//     not GPU execution: WebGL commands run asynchronously). Windows carry its p90.

export type SampleSource = "continuous" | "active-demand";

export interface FrameWindow {
  valid: boolean;
  samples: number;
  p50: number;
  p90: number;
  mean: number;
  at: number;
  synthetic: boolean;
  /** Most recent interval (ms): the window is continuous over this span, however long it is. */
  lastMs?: number;
  /** Estimated display refresh interval (ms), or null while unknown. */
  refreshMs?: number | null;
  /** p90 of the CPU-side render submission time of the sampled frames (ms), or null if not reported. */
  cpuP90?: number | null;
  /** Which loop produced the samples. */
  source?: SampleSource | "mixed";
}

export interface FrameInfo {
  synthetic?: boolean;
  source?: SampleSource;
  /** CPU-side time of the previous draw call, in milliseconds. */
  cpuMs?: number;
}

export interface SamplerOptions {
  windowMs?: number;
  minSamples?: number;
  /** Fraction of windowMs the accepted intervals must cover for a valid window. */
  minCoverage?: number;
  warmupFrames?: number;
  maxGapMs?: number;
  /** Consecutive intervals above this belong to a slow run (see the header). */
  slowFrameMs?: number;
  slowRunFrames?: number;
  slowRunMs?: number;
  /** A longer interval is never a frame time (system sleep, debugger). */
  maxFrameMs?: number;
  emitEveryMs?: number;
  /** Intervals a window needs before its median may lower the cadence estimate. */
  cadenceMinSamples?: number;
}

const percentile = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
const MIN_CADENCE_MS = 1000 / 250;
const MAX_CADENCE_MS = 1000 / 24;

interface Interval {
  at: number;
  ms: number;
  synthetic: boolean;
  source: SampleSource;
  cpuMs: number | null;
}

export class FrameSampler {
  private intervals: Interval[] = [];
  private slowRun: Interval[] = [];
  private last: number | null = null;
  private warmup = 0;
  private lastEmit = 0;
  private cadence: number | null = null;
  private readonly listeners = new Set<(window: FrameWindow) => void>();
  readonly options: Required<SamplerOptions>;
  readonly stats = {
    frames: 0,
    accepted: 0,
    discardedWarmup: 0,
    discardedGaps: 0,
    /** Frames measured as part of a run of extremely slow frames. */
    slowRunFrames: 0,
    windows: 0,
    pauses: 0,
    resets: {} as Record<string, number>,
    acceptedBySource: { continuous: 0, "active-demand": 0 } as Record<SampleSource, number>,
    cadenceSource: "unknown" as "unknown" | "probe" | "observed",
  };
  lastWindow: FrameWindow | null = null;
  /** Diagnostics only: ignore real frames while synthetic samples are injected (labelled synthetic). */
  syntheticOnly = false;

  constructor(options: SamplerOptions = {}) {
    this.options = { windowMs: 2000, minSamples: 5, minCoverage: 0.6, warmupFrames: 12, maxGapMs: 1000, slowFrameMs: 250, slowRunFrames: 4, slowRunMs: 3000, maxFrameMs: 15_000, emitEveryMs: 500, cadenceMinSamples: 20, ...options };
    this.warmup = this.options.warmupFrames;
  }

  /** Estimated display refresh interval in milliseconds, or null while unknown. */
  get cadenceMs(): number | null {
    return this.cadence;
  }

  /** Seed the cadence estimate from a bounded probe. Only lowers an existing estimate. */
  seedCadence(ms: number) {
    if (!Number.isFinite(ms) || ms <= 0) return;
    this.lowerCadence(ms, "probe");
  }

  onWindow(listener: (window: FrameWindow) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** One rendered frame at `now` (milliseconds). `info === true` is the legacy "synthetic" flag. */
  frame(now: number, info: boolean | FrameInfo = false) {
    const details: FrameInfo = typeof info === "boolean" ? { synthetic: info } : info;
    const synthetic = Boolean(details.synthetic);
    if (this.syntheticOnly && !synthetic) return;
    this.stats.frames += 1;
    const previous = this.last;
    this.last = now;
    if (previous === null) return;
    const ms = now - previous;
    const source = details.source ?? "continuous";
    const interval: Interval = { at: now, ms, synthetic, source, cpuMs: Number.isFinite(details.cpuMs) ? (details.cpuMs as number) : null };
    if (this.inSlowRun(interval)) {
      this.warmup = 0;
      // The whole run is evidence: its first frames were held back until the run was established.
      this.intervals = [...this.intervals.filter((item) => item.at < this.slowRun[0].at), ...this.slowRun];
      this.stats.slowRunFrames += 1;
      this.accept(interval, this.slowRun[0].at);
      return;
    }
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
    this.intervals.push(interval);
    this.accept(interval);
  }

  /** Extends or ends the run of extremely slow frames; true while the run is long enough to be real. */
  private inSlowRun(interval: Interval) {
    const { slowFrameMs, slowRunFrames, slowRunMs, maxFrameMs } = this.options;
    if (interval.ms <= slowFrameMs || interval.ms > maxFrameMs) {
      this.slowRun = [];
      return false;
    }
    this.slowRun.push(interval);
    let total = this.slowRun.reduce((sum, item) => sum + item.ms, 0);
    // Keep only what establishes the run: the window must follow the current speed.
    while (this.slowRun.length > slowRunFrames && total - this.slowRun[0].ms >= slowRunMs) total -= (this.slowRun.shift() as Interval).ms;
    return this.slowRun.length >= slowRunFrames && total >= slowRunMs;
  }

  /** Counts an accepted interval, trims the window (never past `keepFrom`) and emits it when due. */
  private accept({ at: now, source }: Interval, keepFrom = Infinity) {
    this.stats.accepted += 1;
    this.stats.acceptedBySource[source] += 1;
    const cutoff = Math.min(now - this.options.windowMs, keepFrom);
    while (this.intervals.length > 0 && this.intervals[0].at < cutoff) this.intervals.shift();
    if (now - this.lastEmit >= this.options.emitEveryMs) {
      this.lastEmit = now;
      this.emit(now);
    }
  }

  /**
   * The demand stream stopped (a frame rendered without a sustained request). The next frame starts
   * a new interval; the time in between is idle, not a frame time. Earlier intervals stay in the
   * window (they were real) and no new warm-up is needed (nothing was reset on the GPU).
   */
  pause(reason = "demand-idle") {
    // Counted for every demand frame that is not a sample (diagnostics), even if already paused.
    this.stats.pauses += 1;
    this.stats.resets[`pause:${reason}`] = (this.stats.resets[`pause:${reason}`] ?? 0) + 1;
    this.last = null;
    this.slowRun = [];
  }

  reset(reason: string) {
    this.stats.resets[reason] = (this.stats.resets[reason] ?? 0) + 1;
    this.intervals = [];
    this.slowRun = [];
    this.last = null;
    this.warmup = this.options.warmupFrames;
    this.lastWindow = null;
  }

  private lowerCadence(ms: number, source: "probe" | "observed") {
    const clamped = Math.min(MAX_CADENCE_MS, Math.max(MIN_CADENCE_MS, ms));
    if (this.cadence === null || clamped < this.cadence - 0.05) {
      this.cadence = clamped;
      this.stats.cadenceSource = source;
    }
  }

  private emit(now: number) {
    const sorted = this.intervals.map((item) => item.ms).sort((a, b) => a - b);
    const covered = sorted.reduce((sum, value) => sum + value, 0);
    // A slow run holds at least `slowRunFrames` intervals; more would take too long at 1 fps and below.
    const enough = sorted.length >= this.options.minSamples || (this.slowRun.length >= this.options.slowRunFrames && sorted.length >= this.options.slowRunFrames);
    const valid = enough && covered >= this.options.windowMs * this.options.minCoverage;
    const p50 = sorted.length ? percentile(sorted, 0.5) : 0;
    const synthetic = this.intervals.some((item) => item.synthetic);
    // The fastest sustained real cadence lowers the refresh estimate (never raises it).
    if (valid && !synthetic && sorted.length >= this.options.cadenceMinSamples) this.lowerCadence(p50, "observed");
    const costs = this.intervals.map((item) => item.cpuMs).filter((value): value is number => value !== null).sort((a, b) => a - b);
    const sources = new Set(this.intervals.map((item) => item.source));
    const window: FrameWindow = {
      valid,
      samples: sorted.length,
      p50,
      p90: sorted.length ? percentile(sorted, 0.9) : 0,
      mean: sorted.length ? covered / sorted.length : 0,
      at: now,
      synthetic,
      lastMs: this.intervals.at(-1)?.ms,
      refreshMs: this.cadence,
      cpuP90: costs.length ? percentile(costs, 0.9) : null,
      source: sources.size > 1 ? "mixed" : sources.size === 1 ? [...sources][0] : undefined,
    };
    this.stats.windows += 1;
    this.lastWindow = window;
    for (const listener of [...this.listeners]) listener(window);
  }
}
