// Unified motion scheduling (Phase 02.4). See MOTION-SCHEDULING-AND-RENDER-INTEGRATION.md.
//
// Strategy: GSAP's ticker is the single motion clock. It drives every GSAP timeline (DOM and 3D
// alike) and, through `subscribeFrame`, the few non-GSAP clocks (hold charging, composition sync).
// Timelines write authoritative ProgressValues; consumers apply them. Consumers that change
// something the WebGL renderer draws call `requestRender()`, which asks the demand renderer for
// one frame through the render bridge. Consequences:
//   - DOM motion runs with no canvas, with a failed or lost WebGL context, and never wakes the GPU.
//   - 3D motion renders exactly while progress changes; when the timeline completes, no further
//     frames are requested and the demand renderer becomes idle again.
//   - There is no second requestAnimationFrame loop: frame subscribers share ONE ticker listener,
//     which is removed when the last subscriber leaves, so GSAP's ticker can auto-sleep.
//   - React Three Fiber keeps its own (single) render loop; it is never used to drive GSAP, so a
//     demand renderer that is idle cannot deadlock a motion that needs to start.
// This file is pure: the ticker and the bridge are injected (gsapRuntime.ts wires the real ones).

import type { RenderBridge } from "../rendering/renderBridge";

export type FrameCallback = (deltaMs: number, timeMs: number) => void;

/** Minimal ticker surface (gsap.ticker in the app, a manual ticker in unit tests). */
export interface MotionTicker {
  add(callback: (time: number, deltaMs: number) => void): void;
  remove(callback: (time: number, deltaMs: number) => void): void;
}

export interface SchedulerStats {
  frameSubscribers: number;
  tickerListenerAttached: boolean;
  ticks: number;
  renderRequests: number;
  renderRequestsRefused: number;
}

export class MotionScheduler {
  private readonly subscribers = new Set<FrameCallback>();
  private attached = false;
  private ticks = 0;
  private renderRequests = 0;
  private renderRequestsRefused = 0;

  constructor(
    private readonly ticker: MotionTicker,
    private readonly bridge: () => RenderBridge | null,
  ) {}

  /** Ask the shared demand renderer for one frame. Returns false when no usable renderer exists. */
  requestRender(): boolean {
    const bridge = this.bridge();
    if (!bridge || !bridge.isAvailable()) {
      this.renderRequestsRefused += 1;
      return false;
    }
    this.renderRequests += 1;
    bridge.invalidate();
    return true;
  }

  /** Whether a usable renderer is currently attached. */
  rendererAvailable(): boolean {
    return Boolean(this.bridge()?.isAvailable());
  }

  /** Per-tick callback on the shared motion clock. Unsubscribe as soon as it is not needed. */
  subscribeFrame(callback: FrameCallback): () => void {
    // Attach BEFORE adding: waking GSAP's sleeping ticker dispatches a tick synchronously
    // (gsap-core: wake() → _tick(2)). The new subscriber must not run inside its own
    // subscribeFrame call, before the caller has stored the unsubscribe function.
    this.attach();
    this.subscribers.add(callback);
    return () => {
      this.subscribers.delete(callback);
      if (this.subscribers.size === 0) this.detach();
    };
  }

  stats(): SchedulerStats {
    return {
      frameSubscribers: this.subscribers.size,
      tickerListenerAttached: this.attached,
      ticks: this.ticks,
      renderRequests: this.renderRequests,
      renderRequestsRefused: this.renderRequestsRefused,
    };
  }

  private readonly onTick = (time: number, deltaMs: number) => {
    this.ticks += 1;
    for (const callback of [...this.subscribers]) {
      try {
        callback(deltaMs, time * 1000);
      } catch {
        /* one consumer must not stop the clock for the others */
      }
    }
  };

  private attach() {
    if (this.attached) return;
    this.attached = true;
    this.ticker.add(this.onTick);
  }

  private detach() {
    if (!this.attached) return;
    this.attached = false;
    this.ticker.remove(this.onTick);
  }
}
