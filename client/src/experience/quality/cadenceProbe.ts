// Display cadence probe (Phase 02.6, Gate A). Imported by the lazy renderer runtime only.
//
// One BOUNDED requestAnimationFrame chain (default 48 frames, about 0.8 s at 60 Hz) measures the
// display refresh interval once, when the renderer starts and the document is visible. It is not a
// render loop: it draws nothing, wakes no GPU work and ends by itself (or when cancelled). rAF
// intervals are never shorter than the refresh interval but a busy page (or a heavy scene rendering at
// the same time) makes them LONGER, so the 20th percentile is used instead of the median. Any remaining
// error is biased HIGH; the controller therefore never uses the estimate to relax a budget, and an
// upgrade needs refresh ≤ the target tier's budget (controller.ts). The sampler afterwards lowers the
// estimate from sustained observed cadence.

export interface CadenceProbeResult {
  refreshMs: number;
  intervals: number;
  p20: number;
  p50: number;
  hz: number;
}

type Raf = (callback: (time: number) => void) => number;
type Caf = (handle: number) => void;

export function probeDisplayCadence(
  onResult: (result: CadenceProbeResult) => void,
  frames = 48,
  raf: Raf = (callback) => requestAnimationFrame(callback),
  caf: Caf = (handle) => cancelAnimationFrame(handle),
): () => void {
  const intervals: number[] = [];
  let last: number | null = null;
  let handle: number | null = null;
  let cancelled = false;
  let callbacks = 0;
  const step = (time: number) => {
    handle = null;
    callbacks += 1;
    if (cancelled) return;
    if (last !== null) {
      const interval = time - last;
      // Ignore sub-millisecond duplicates and long stalls (hidden tab, debugger, GC pause).
      if (interval >= 2 && interval <= 100) intervals.push(interval);
    }
    last = time;
    if (intervals.length >= frames) {
      const sorted = intervals.slice().sort((a, b) => a - b);
      const p20 = sorted[Math.floor(sorted.length * 0.2)];
      const p50 = sorted[Math.floor(sorted.length * 0.5)];
      onResult({ refreshMs: p20, intervals: sorted.length, p20, p50, hz: Math.round(1000 / p20) });
      return;
    }
    // Bounded: give up after 4× the requested frames (e.g. constantly stalled main thread).
    if (callbacks < frames * 4) handle = raf(step);
  };
  handle = raf(step);
  return () => {
    cancelled = true;
    if (handle !== null) caf(handle);
    handle = null;
  };
}
