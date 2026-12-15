// Owned GSAP timelines (Phase 02.4). See GSAP-TIMELINE-LIFECYCLE.md.
//
// Every timeline belongs to a MotionScope: the application, a scene (created in prepare() and
// disposed with the scene's ResourceScope), a transition, a control or a local DOM feature. A scope
// wraps a gsap.context() limited to its root element, so selector text never reaches outside the
// owning feature, and everything created inside (tweens, timelines, ScrollTriggers, pins) is
// cleaned up with the scope:
//   kill()            stop every owned timeline; animated values stay where they are
//   revert()          gsap.context().revert(): stop and restore inline styles, remove ScrollTriggers
//                     and pin spacers
//   dispose(options)  final: kill or revert, release property claims, mark late callbacks dead
// Callbacks created through the scope are guarded: after dispose they do nothing, so a late
// onUpdate/onComplete can never write into a disposed scene or a new scene.

import { gsap, motionScheduler } from "./gsapRuntime";
import type { MotionScheduler } from "./scheduler";
import { MotionOwnership, motionOwnership, type MotionClaim, type PreemptReason } from "./ownership";
import { MotionEvents, motionEvents } from "./events";
import type { ProgressValue } from "./progress";

export type MotionOutcome = "completed" | "reversed" | "killed";

export interface DriveOptions {
  /** Target progress (default 1). */
  to?: number;
  /** Start value (default: the progress' current value, so interrupted motion never snaps). */
  from?: number;
  /** Seconds. */
  duration: number;
  ease?: string;
  paused?: boolean;
  /** The consumers of this progress change what the WebGL renderer draws. */
  renders3D?: boolean;
  /**
   * Keep the timeline owned after it completes (to reverse or replay it later). By default a
   * completed timeline is released immediately, so long-lived scopes never accumulate timelines.
   */
  retain?: boolean;
  label?: string;
}

let liveTimelines = 0;
const liveScopes = new Set<MotionScope>();

export const motionRegistry = {
  /** Owned timelines not yet killed (completed ones stay owned until their scope ends). */
  liveTimelines: () => liveTimelines,
  /** Owned timelines currently playing. */
  activeTimelines: () => [...liveScopes].reduce((sum, scope) => sum + scope.activeTimelineCount, 0),
  liveScopes: () => liveScopes.size,
  scopeOwners: () => [...liveScopes].map((scope) => scope.owner),
};

export class MotionHandle {
  private finished = false;
  private resolveDone!: (outcome: MotionOutcome) => void;
  readonly done: Promise<MotionOutcome>;

  constructor(
    readonly timeline: gsap.core.Timeline,
    private readonly onFinish: (handle: MotionHandle) => void,
  ) {
    this.done = new Promise((resolve) => (this.resolveDone = resolve));
  }

  get killed() {
    return this.finished;
  }

  play() {
    if (!this.finished) this.timeline.play();
    return this;
  }

  pause() {
    if (!this.finished) this.timeline.pause();
    return this;
  }

  resume() {
    if (!this.finished) this.timeline.resume();
    return this;
  }

  reverse() {
    if (!this.finished) this.timeline.reverse();
    return this;
  }

  /** Seek the timeline to a normalized position (renders that state immediately). */
  seek(progress: number) {
    if (!this.finished) this.timeline.progress(Math.min(1, Math.max(0, progress)));
    return this;
  }

  progress() {
    return this.timeline.progress();
  }

  isActive() {
    return !this.finished && this.timeline.isActive();
  }

  /** Stop permanently, keeping the current animated values. */
  kill() {
    this.settle("killed");
  }

  /** @internal */
  settle(outcome: MotionOutcome, release = outcome === "killed") {
    if (this.finished) return;
    if (release) {
      this.finished = true;
      this.timeline.kill();
      this.onFinish(this);
    }
    this.resolveDone(outcome);
  }
}

export interface MotionScopeOptions {
  root?: Element | null;
  scheduler?: MotionScheduler;
  ownership?: MotionOwnership;
  events?: MotionEvents;
}

export class MotionScope {
  private readonly context: gsap.Context;
  private readonly handles = new Set<MotionHandle>();
  private readonly claims = new Set<MotionClaim>();
  private disposedFlag = false;
  private readonly scheduler: MotionScheduler;
  private readonly ownership: MotionOwnership;
  private readonly events: MotionEvents;

  constructor(
    readonly owner: string,
    options: MotionScopeOptions = {},
  ) {
    this.scheduler = options.scheduler ?? motionScheduler;
    this.ownership = options.ownership ?? motionOwnership;
    this.events = options.events ?? motionEvents;
    this.context = gsap.context(() => {}, options.root ?? undefined);
    liveScopes.add(this);
  }

  get disposed() {
    return this.disposedFlag;
  }

  get timelineCount() {
    return this.handles.size;
  }

  get activeTimelineCount() {
    let active = 0;
    for (const handle of this.handles) if (handle.isActive()) active += 1;
    return active;
  }

  /** Run code inside the scope's gsap.context (selectors scoped to the root; cleaned up with it). */
  add<T>(create: () => T): T | undefined {
    if (this.disposedFlag) return undefined;
    let result: T | undefined;
    this.context.add(() => {
      result = create();
    });
    return result;
  }

  /** Wrap a callback so it becomes a no-op once the scope is disposed (late-callback protection). */
  guard<A extends unknown[]>(callback: (...args: A) => void): (...args: A) => void {
    return (...args: A) => {
      if (!this.disposedFlag) callback(...args);
    };
  }

  /**
   * Animate an authoritative progress value with a GSAP timeline. The timeline writes only the
   * progress; consumers apply it. 3D consumers get one render request per update.
   */
  drive(progress: ProgressValue, options: DriveOptions): MotionHandle | null {
    if (this.disposedFlag) return null;
    const proxy = { value: options.from ?? progress.value };
    const label = options.label ?? progress.label;
    let started = false;
    let handle: MotionHandle | null = null;
    // Created outside every gsap.context: a context keeps a reference to each animation ever made in it,
    // also finished ones, so a long-lived scope (a transition driver) would grow without end. Nothing is
    // lost: this timeline only animates `proxy`, and the scope stops it through its handle.
    let timeline!: gsap.core.Timeline;
    this.context.ignore(() => {
      timeline = gsap.timeline({
        paused: true,
        onStart: this.guard(() => {
          if (!started) this.events.emit("motion-started", this.owner, label);
          started = true;
        }),
        onUpdate: this.guard(() => {
          progress.set(proxy.value);
          if (options.renders3D) this.scheduler.requestRender();
        }),
        onComplete: this.guard(() => {
          this.events.emit("motion-completed", this.owner, label, progress.value);
          handle?.settle("completed", !options.retain);
        }),
        onReverseComplete: this.guard(() => handle?.settle("reversed", !options.retain)),
      });
      timeline.fromTo(proxy, { value: proxy.value }, { value: options.to ?? 1, duration: options.duration, ease: options.ease ?? "none" });
    });
    liveTimelines += 1;
    handle = new MotionHandle(timeline, (finished) => {
      if (!this.handles.delete(finished)) return;
      liveTimelines -= 1;
      if (timeline.progress() < 1 && !this.disposedFlag) this.events.emit("motion-interrupted", this.owner, label, progress.value);
    });
    this.handles.add(handle);
    if (!options.paused) handle.play();
    return handle;
  }

  /** Claim a property of a target for this scope; released with the scope. */
  claim(target: object, property: string, priority: number, onPreempt?: (reason: PreemptReason) => void): MotionClaim | null {
    if (this.disposedFlag) return null;
    const claim = this.ownership.claim({ target, property, owner: this.owner, priority, onPreempt });
    if (claim) this.claims.add(claim);
    return claim;
  }

  /** Request one renderer frame (for consumers updated outside a driven timeline). */
  requestRender() {
    return this.disposedFlag ? false : this.scheduler.requestRender();
  }

  /** Stop every owned timeline; animated values stay as they are. */
  kill() {
    for (const handle of [...this.handles]) handle.kill();
  }

  /** Stop everything and restore what the scope changed (inline styles, ScrollTriggers, pins). */
  revert() {
    this.kill();
    this.context.revert();
  }

  /** Final and idempotent. `revert: true` restores animated DOM state; otherwise it is kept. */
  dispose({ revert = false }: { revert?: boolean } = {}) {
    if (this.disposedFlag) return;
    // Mark first: any callback fired while stopping is already a no-op.
    this.disposedFlag = true;
    if (revert) this.revert();
    else {
      this.kill();
      this.context.kill();
    }
    for (const claim of this.claims) claim.release();
    this.claims.clear();
    liveScopes.delete(this);
  }
}
