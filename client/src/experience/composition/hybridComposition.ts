// Hybrid Composition controller (Phase 02.4). See HYBRID-COMPOSITION-ARCHITECTURE.md.
//
// Mechanism (one shared canvas, no second renderer, no render targets):
//   background visual layer  decorative typography inside #scene-host, painted BEHIND the canvas:
//                            the real WebGL object occludes it
//   shared WebGL layer       the persistent canvas (alpha), behind the content layer
//   interleaved typography   SEMANTIC headline segments in the content layer. "front" segments are
//                            painted over the object; "behind" segments carry a CSS mask whose hole
//                            is the object's projected silhouette, so the object appears in front of
//                            them. The mask is visual only: text stays selectable and accessible.
//   foreground decoration    aria-hidden, pointer-events: none, above everything in the section
// One authoritative progress → one pose (compositionMath) → (a) the WebGL object's transform and
// (b) every mask's CSS custom properties. Layout changes (resize, scroll, text size) recompute the
// same pose. In DOM-only mode (no renderer, context lost, other scene active) or with reduced
// motion, masks are removed and the semantic headline is fully visible.

import { compositionPose, type CompositionCamera, type CompositionPose, type Viewport } from "./compositionMath";
import type { ProgressValue } from "../motion/progress";

export type CompositionMode = "hybrid" | "dom-only" | "reduced-motion";

export interface HybridCompositionOptions {
  section: HTMLElement;
  headline: HTMLElement;
  /** Path endpoints: the object travels from the start of `pathStart` to the end of `pathEnd`
   *  (default: the headline), so it crosses both segments also when the headline wraps. */
  pathStart?: HTMLElement;
  pathEnd?: HTMLElement;
  /** Semantic segments the object passes in front of (they receive the mask). */
  behindSegments: HTMLElement[];
  /** Decorative background typography painted behind the canvas (aria-hidden). */
  backLayer?: HTMLElement | null;
  progress: ProgressValue;
  camera: CompositionCamera;
  /** Size of the scene host (= canvas). */
  viewport: () => Viewport;
  /** Host origin in client coordinates (the fixed host starts at 0, 0). */
  hostOrigin?: () => { left: number; top: number };
  /** WebGL consumer: receives every pose. */
  onPose: (pose: CompositionPose) => void;
}

export interface HybridCompositionHandle {
  setMode(mode: CompositionMode): void;
  mode(): CompositionMode;
  recompute(): CompositionPose | null;
  lastPose(): CompositionPose | null;
  stats(): { listeners: number; recomputes: number };
  dispose(): void;
}

export function attachHybridComposition(options: HybridCompositionOptions): HybridCompositionHandle {
  let mode: CompositionMode = "dom-only";
  let pose: CompositionPose | null = null;
  let recomputes = 0;
  let disposed = false;
  const removers: Array<() => void> = [];
  const origin = options.hostOrigin ?? (() => ({ left: 0, top: 0 }));

  const apply = () => {
    options.section.dataset.compositionMode = mode;
  };

  const recompute = () => {
    if (disposed) return null;
    recomputes += 1;
    const viewport = options.viewport();
    if (!(viewport.width > 0 && viewport.height > 0)) return pose;
    const host = origin();
    const rect = options.headline.getBoundingClientRect();
    const start = (options.pathStart ?? options.headline).getBoundingClientRect();
    const end = (options.pathEnd ?? options.headline).getBoundingClientRect();
    const lineHeight = Math.min(start.height, end.height);
    const radius = Math.max(18, Math.min(lineHeight * 0.62, viewport.width * 0.16));
    pose = compositionPose(options.progress.value, {
      from: { x: start.left - host.left - radius * 0.4, y: start.top - host.top + start.height / 2 },
      to: { x: end.right - host.left + radius * 0.4, y: end.top - host.top + end.height / 2 },
      arc: lineHeight * 0.35,
      radius,
      camera: options.camera,
      viewport,
    });
    for (const segment of options.behindSegments) {
      const box = segment.getBoundingClientRect();
      segment.style.setProperty("--hc-x", `${(pose.screen.x + host.left - box.left).toFixed(2)}px`);
      segment.style.setProperty("--hc-y", `${(pose.screen.y + host.top - box.top).toFixed(2)}px`);
      segment.style.setProperty("--hc-r", `${pose.screen.r.toFixed(2)}px`);
    }
    if (options.backLayer) {
      // Centre the decorative layer on the headline's midline (its own height is its line box).
      const centreY = rect.top - host.top + rect.height / 2;
      options.backLayer.style.transform = `translate(${(rect.left - host.left).toFixed(1)}px, ${centreY.toFixed(1)}px) translateY(-50%)`;
      options.backLayer.style.width = `${rect.width.toFixed(1)}px`;
    }
    options.onPose(pose);
    return pose;
  };

  const on = (target: Window | Document, type: string, handler: () => void) => {
    target.addEventListener(type, handler, { passive: true });
    removers.push(() => target.removeEventListener(type, handler));
  };
  on(window, "resize", recompute);
  on(window, "scroll", recompute);
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(() => recompute()) : null;
  observer?.observe(options.headline);
  removers.push(() => observer?.disconnect());
  removers.push(options.progress.subscribe(() => recompute()));
  apply();
  recompute();

  return {
    setMode(next) {
      if (disposed || next === mode) return;
      mode = next;
      apply();
      recompute();
    },
    mode: () => mode,
    recompute,
    lastPose: () => pose,
    stats: () => ({ listeners: removers.length, recomputes }),
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const remove of removers.splice(0)) remove();
      delete options.section.dataset.compositionMode;
      for (const segment of options.behindSegments) {
        segment.style.removeProperty("--hc-x");
        segment.style.removeProperty("--hc-y");
        segment.style.removeProperty("--hc-r");
      }
    },
  };
}
