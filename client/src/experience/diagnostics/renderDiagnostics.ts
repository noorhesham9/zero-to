// Renderer diagnostics (Phase 02.3).
//
// Counters are kept in every build (they are plain numbers, updated without React state).
// They are exposed on window ONLY in development and in the dedicated diagnostics build
// (`vite build --mode diagnostics`), never in the normal production build: the exposure is
// guarded by `import.meta.env.DEV || import.meta.env.MODE === "diagnostics"`, which Vite
// replaces with `false` in production so the code is removed.

import type { DirectorEvent, DirectorSnapshot } from "../scenes/SceneDirector";
import type { RendererState } from "../rendering/rendererState";

export const DIAGNOSTICS_GLOBAL = "__ZERO_TO_RENDERING__";
export const CONTROLLER_GLOBAL = "__ZERO_TO_RENDERER_CONTROLLER__";
export const FIXTURES_GLOBAL = "__ZERO_TO_RENDER_FIXTURES__";

export interface RenderCounters {
  /** Frames rendered by the React Three Fiber loop (useFrame calls). */
  frames: number;
  invalidations: number;
  /** WebGLRenderer instances created in this page load (also after a failed or released one). */
  rendererCreations: number;
  canvasElementsCreated: number;
  contextLostEvents: number;
  contextRestoredEvents: number;
  rendererInitMs: number | null;
  lastActivationMs: number | null;
  /** Phase 02.5: quality changes applied to the drawing buffer (pixel ratio) of the same renderer. */
  qualityApplications: number;
  /** Phase 02.5: draws skipped because the context was already lost (before its event). */
  lostContextDrawsSkipped: number;
  /** Phase 02.6: demand-rendered frames sampled as part of a sustained motion stream. */
  activeDemandFrames: number;
  /** Phase 02.6: frames requested from inside a sustained demand frame (loop keep-alive). */
  demandKeepAlives: number;
}

export const renderCounters: RenderCounters = {
  frames: 0,
  invalidations: 0,
  rendererCreations: 0,
  canvasElementsCreated: 0,
  contextLostEvents: 0,
  contextRestoredEvents: 0,
  rendererInitMs: null,
  lastActivationMs: null,
  qualityApplications: 0,
  lostContextDrawsSkipped: 0,
  activeDemandFrames: 0,
  demandKeepAlives: 0,
};

/** Bounded lifecycle event log (most recent last). */
export const lifecycleLog: Array<DirectorEvent & { at: number }> = [];
export function recordLifecycleEvent(event: DirectorEvent) {
  lifecycleLog.push({ ...event, at: Math.round(performance.now()) });
  if (lifecycleLog.length > 500) lifecycleLog.shift();
}

export interface RendererIdentity {
  canvasId: number | null;
  rendererId: number | null;
  contextId: number | null;
}

export interface RenderSnapshot {
  renderer: RendererState | null;
  director: DirectorSnapshot | null;
  identity: RendererIdentity;
  counters: RenderCounters;
  frameloop: string | null;
  canvas: { width: number; height: number; cssWidth: number; cssHeight: number; dpr: number } | null;
  camera: { aspect: number; fov: number; position: [number, number, number] } | null;
  memory: { geometries: number; textures: number } | null;
  render: { calls: number; triangles: number; frame: number } | null;
  programs: number | null;
  /** Program names with their use counts (diagnostics: which shader variants are alive). */
  programKeys: string[] | null;
  ledger: unknown;
  sharedResources: number;
  contextLost: boolean | null;
  backend: { version: string; renderer: string } | null;
  /** Phase 02.6: bounded display-cadence probe result and the last CPU-side draw time. */
  cadenceProbe: { refreshMs: number; intervals: number; p20: number; p50: number; hz: number } | null;
  lastDrawCpuMs: number | null;
  /** Phase 02.6: frame sampler state (Gate B), readable from every lab. */
  sampler: { frames: number; accepted: number; pauses: number; acceptedBySource: Record<string, number>; resets: Record<string, number>; cadenceMs: number | null; lastWindow: unknown };
}

export interface RenderDiagnosticsApi {
  snapshot(): RenderSnapshot;
  events(): Array<DirectorEvent & { at: number }>;
  /** Render one frame synchronously and read the pixel at normalized (x, y) from the top left. */
  sample(x: number, y: number): [number, number, number, number] | null;
  invalidate(): void;
  /** WEBGL_lose_context; returns false when the extension is unavailable. */
  loseContext(): boolean;
  restoreContext(): boolean;
  /** Phase 02.5: lose the context and draw a new program before the loss event (regression probe). */
  loseContextAndDrawNewProgram(): number | null;
  /** Request a scene directly (bypasses routes; diagnostics only). */
  request(id: string | null): void;
  retryFailed(): void;
}

// Latest Scene Director snapshot, published by the runtime for status displays (the render lab).
let latestDirectorSnapshot: DirectorSnapshot | null = null;
const directorListeners = new Set<() => void>();
export const directorSnapshotStore = {
  get: (): DirectorSnapshot | null => latestDirectorSnapshot,
  set(snapshot: DirectorSnapshot | null) {
    latestDirectorSnapshot = snapshot;
    for (const listener of directorListeners) listener();
  },
  subscribe(listener: () => void): () => void {
    directorListeners.add(listener);
    return () => directorListeners.delete(listener);
  },
};
