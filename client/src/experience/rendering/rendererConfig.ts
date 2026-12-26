// Conservative renderer defaults (Phase 02.3), for three.js 0.173 / React Three Fiber 8.18.
// Rationale for each value: SHARED-CANVAS-ARCHITECTURE.md §6. Final quality profiles, tone
// mapping, shadows and post-processing belong to the Quality Engine and art-direction phases.

import type { WebGLRendererParameters } from "three";

export const RENDERER_PARAMETERS: Readonly<Omit<WebGLRendererParameters, "canvas">> = Object.freeze({
  // Cheap for the current geometry; the Quality Engine (02.5) may disable it per tier.
  antialias: true,
  // Transparent clear: the page background shows through and DOM layers composite normally.
  alpha: true,
  premultipliedAlpha: true,
  depth: true,
  // The street's billboards open into depth through stencil windows (journey/worlds.js).
  stencil: true,
  // Do not force the discrete GPU on dual-GPU laptops for diagnostic content.
  powerPreference: "default",
  preserveDrawingBuffer: false,
  // Software rendering is accepted for now; whether to fall back on it is a Quality Engine decision.
  failIfMajorPerformanceCaveat: false,
});

/** Device-pixel-ratio range given to React Three Fiber: never above 2. */
export const DPR_RANGE: readonly [number, number] = [1, 2];

/** NoToneMapping (flat) and sRGB output (not linear): palette colours render as authored. */
export const COLOR_MANAGEMENT = Object.freeze({ flat: true, linear: false });
