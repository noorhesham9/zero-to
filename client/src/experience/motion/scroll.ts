// Native-scroll progress (Phase 02.4). See SCROLLTRIGGER-AND-NATIVE-SCROLL-FOUNDATION.md.
// ScrollTrigger (GSAP 3.15.1) measures the native document scroll; nothing hijacks or smooths
// scrolling (no Lenis). Each ScrollTrigger is created inside its owner's MotionScope, so leaving
// the route reverts it: the trigger, its pin spacer and its inline styles are removed without
// touching triggers that belong to other owners (no global ScrollTrigger.killAll()).

import { gsap } from "./gsapRuntime";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { MotionScope } from "./MotionScope";
import type { ProgressValue, ProgressDirection } from "./progress";

gsap.registerPlugin(ScrollTrigger);

export interface ScrollProgressOptions {
  trigger: Element;
  progress: ProgressValue;
  start?: string;
  end?: string;
  /** Pin the trigger element while its progress runs (never with reduced motion). */
  pin?: boolean;
  /** true = progress follows the scroll position; a number = seconds of catch-up smoothing. */
  scrub?: boolean | number;
  reducedMotion?: boolean;
  renders3D?: boolean;
  onDirection?: (direction: ProgressDirection) => void;
}

export interface ScrollProgressHandle {
  trigger: ScrollTrigger | null;
  refresh(): void;
}

/**
 * Bind a progress value to the native scroll position of `trigger`. With reduced motion no
 * trigger is created: the section is not pinned and the progress is set to its final, readable
 * state (1), so all content is reached by ordinary scrolling.
 */
export function bindScrollProgress(scope: MotionScope, options: ScrollProgressOptions): ScrollProgressHandle {
  if (options.reducedMotion) {
    options.progress.set(1);
    if (options.renders3D) scope.requestRender();
    return { trigger: null, refresh: () => {} };
  }
  const proxy = { value: options.progress.value };
  const trigger =
    scope.add(() => {
      const animation = gsap.timeline({
        onUpdate: scope.guard(() => {
          options.progress.set(proxy.value);
          if (options.renders3D) scope.requestRender();
        }),
      });
      animation.fromTo(proxy, { value: 0 }, { value: 1, ease: "none", duration: 1 });
      return ScrollTrigger.create({
        trigger: options.trigger,
        start: options.start ?? "top top",
        end: options.end ?? "+=150%",
        pin: options.pin ?? false,
        scrub: options.scrub ?? true,
        animation,
        invalidateOnRefresh: true,
        onUpdate: scope.guard((self: ScrollTrigger) => options.onDirection?.(self.direction as ProgressDirection)),
      });
    }) ?? null;
  return { trigger, refresh: () => ScrollTrigger.refresh() };
}

/** Number of live ScrollTriggers (diagnostics and cleanup checks). */
export const activeScrollTriggers = () => ScrollTrigger.getAll().length;

export { ScrollTrigger };
