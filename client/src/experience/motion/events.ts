// Typed motion events (Phase 02.4): the integration point for future sound, HUD and effects.
// Only the events the current foundation emits are defined. Every event names its owner
// (a scene, a control, a transition) and carries a monotonic sequence number. The log is bounded.
// No audio is played; nothing here is an audio engine.

export type MotionEventType =
  | "motion-started"
  | "motion-interrupted"
  | "motion-completed"
  | "hold-started"
  | "hold-milestone"
  | "hold-completed"
  | "hold-restore-started"
  | "hold-restored"
  | "hold-interrupted"
  | "transition-started"
  | "transition-cancelled"
  | "transition-committed";

export interface MotionEvent {
  type: MotionEventType;
  owner: string;
  sequence: number;
  detail?: string;
  value?: number;
}

export type MotionEventListener = (event: MotionEvent) => void;

export class MotionEvents {
  private sequence = 0;
  private readonly listeners = new Set<MotionEventListener>();
  readonly log: MotionEvent[] = [];

  constructor(private readonly limit = 400) {}

  emit(type: MotionEventType, owner: string, detail?: string, value?: number): MotionEvent {
    const event: MotionEvent = { type, owner, sequence: ++this.sequence, detail, value };
    this.log.push(event);
    if (this.log.length > this.limit) this.log.shift();
    for (const listener of [...this.listeners]) {
      try {
        listener(event);
      } catch {
        /* a consumer must never break the emitter */
      }
    }
    return event;
  }

  subscribe(listener: MotionEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  get listenerCount() {
    return this.listeners.size;
  }
}

/** The application's motion event stream. */
export const motionEvents = new MotionEvents();
