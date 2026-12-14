// Technical transition driver (Phase 02.4). See TECHNICAL-TRANSITION-LIFECYCLE.md.
// TECHNICAL — not one of the eight cinematic transition families (Phase 05).
//
// One authoritative progress value spans the whole transition:
//   0 → 0.5  "out" phase, before the commit (the outgoing scene is still active)
//   0.5 → 1  "in" phase, after the Scene Director committed the new scene
// Consumers (here: a DOM veil) read the progress. Each phase animates from the CURRENT value, so a
// newer navigation that interrupts a transition continues smoothly instead of snapping. A phase
// rejects with an AbortError when the director aborts its signal; the director then never commits
// the obsolete scene.

import type { SceneTransitionDriver, TransitionContext } from "../scenes/SceneDirector";
import type { MotionScope } from "./MotionScope";
import type { ProgressValue } from "./progress";
import type { MotionEvents } from "./events";

export interface VeilTransitionOptions {
  scope: MotionScope;
  progress: ProgressValue;
  events: MotionEvents;
  /** Seconds per phase. */
  phaseDuration?: number;
  reducedMotion?: () => boolean;
}

export function createTechnicalTransitionDriver(options: VeilTransitionOptions): SceneTransitionDriver {
  const { scope, progress, events } = options;
  return {
    run(context: TransitionContext) {
      return new Promise<void>((resolve, reject) => {
        const owner = `transition#${context.token}`;
        const abort = () => reject(new DOMException(`transition ${context.phase} cancelled`, "AbortError"));
        if (context.signal.aborted) {
          abort();
          return;
        }
        if (context.phase === "out") {
          // A completed previous transition left the progress at 1; 0 and 1 look the same.
          if (progress.value >= 1) progress.set(0);
          events.emit("transition-started", owner, `${context.fromId} → ${context.toId}`);
        } else {
          // The "in" phase only runs after the director has committed the new scene.
          events.emit("transition-committed", owner, `${context.toId}`);
        }
        const reduced = options.reducedMotion?.() ?? false;
        const handle = scope.drive(progress, {
          to: context.phase === "out" ? 0.5 : 1,
          duration: reduced ? 0 : (options.phaseDuration ?? 0.45),
          ease: "power1.inOut",
          label: `transition-${context.phase}`,
        });
        if (!handle) {
          abort();
          return;
        }
        const onAbort = () => {
          handle.kill();
          events.emit("transition-cancelled", owner, `${context.phase} phase`, progress.value);
          abort();
        };
        context.signal.addEventListener("abort", onAbort, { once: true });
        void handle.done.then((outcome) => {
          context.signal.removeEventListener("abort", onAbort);
          if (outcome !== "completed") return;
          if (context.phase === "in") progress.set(0);
          resolve();
        });
      });
    },
  };
}
