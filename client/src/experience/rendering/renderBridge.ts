// Render bridge (Phase 02.4). The only connection between motion code and the shared renderer.
// The renderer runtime registers itself here while it is usable; motion code asks for frames and
// reads availability through it. This module imports nothing heavy, so neither the renderer chunk
// nor the public bundle pulls in GSAP, and motion code never imports three.js or the runtime.

import type { SceneDirector } from "../scenes/SceneDirector";

export interface RenderBridge {
  /** Request one frame from the demand renderer. No-op while unavailable. */
  invalidate(): void;
  /** False while the context is lost, the renderer is disposed or not created. */
  isAvailable(): boolean;
  /** The shared renderer's Scene Director (for the transition driver). */
  director: SceneDirector;
}

let current: RenderBridge | null = null;
const listeners = new Set<(bridge: RenderBridge | null) => void>();

export function setRenderBridge(bridge: RenderBridge | null) {
  current = bridge;
  for (const listener of [...listeners]) listener(bridge);
}

export function getRenderBridge(): RenderBridge | null {
  return current;
}

export function onRenderBridge(listener: (bridge: RenderBridge | null) => void): () => void {
  listeners.add(listener);
  listener(current);
  return () => {
    listeners.delete(listener);
  };
}

// Phase 02.6 (Gate B): the motion clock. gsapRuntime registers GSAP's ticker frame counter here, so
// the renderer can tell a sustained animation (invalidations on consecutive ticks) from sparse
// invalidations without importing GSAP. Returns undefined while no motion runtime is loaded.
let motionClock: (() => number) | null = null;

export function setMotionClock(clock: (() => number) | null) {
  motionClock = clock;
}

export function motionClockFrame(): number | undefined {
  return motionClock ? motionClock() : undefined;
}
