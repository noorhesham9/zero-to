// Demand stream detector (Phase 02.6, Gate B). Pure, no imports.
//
// A demand-rendered scene is "actively animated" while something invalidates it on CONSECUTIVE
// ticks of the motion clock (GSAP's ticker frame counter, registered through the render bridge).
// Several invalidations within one tick keep the current state; a missing tick breaks the stream.
// Without a motion clock nothing is ever sustained (no GSAP motion is loaded, so demand rendering is
// by definition sparse).
//
// GSAP puts its clock to sleep when nothing animates: the tick counter then stops, and the next update
// wakes it one tick later however long ago the last one was. One such step after a pause is therefore no
// evidence; a second consecutive tick is (really slow motion still forms a stream, one frame later).
//
// The renderer uses the result twice:
//   - Sampling: only frames of a sustained stream are frame-time samples; any other demand frame
//     pauses the sampler, so idle time or a deliberately sparse update is never a "slow frame".
//   - Keep-alive: React Three Fiber's demand loop stops after every frame it renders, and the next
//     invalidation (from the following motion tick) can only schedule the frame after that, so
//     GSAP-driven 3D rendered on every SECOND display frame (Phase 02.6 finding). While a stream is
//     sustained, the renderer asks for one more frame from inside the frame (R3F's supported
//     "invalidate during useFrame" path), so the loop stays alive and renders each tick's state in
//     the same display frame as the DOM. One extra frame is rendered when the stream ends.

/** A single tick step over a longer time may be the clock waking up. */
const CLOCK_SLEEP_MS = 250;

export class DemandStream {
  private lastTick: number | null = null;
  private lastAt = 0;
  private steps = 0;
  private sustained = false;
  /** Sustained invalidations seen so far (diagnostics). */
  sustainedNotes = 0;

  /** Record one invalidation at motion tick `tick` and time `now` (ms). Returns whether it continues a stream. */
  note(tick: number | undefined, now = 0): boolean {
    if (tick === undefined) {
      this.reset();
      return false;
    }
    if (tick !== this.lastTick) {
      const consecutive = this.lastTick !== null && tick === this.lastTick + 1;
      this.steps = consecutive ? this.steps + 1 : 0;
      this.sustained = this.steps > 1 || (this.steps === 1 && now - this.lastAt <= CLOCK_SLEEP_MS);
      this.lastTick = tick;
      this.lastAt = now;
    }
    if (this.sustained) this.sustainedNotes += 1;
    return this.sustained;
  }

  reset() {
    this.lastTick = null;
    this.steps = 0;
    this.sustained = false;
  }
}
