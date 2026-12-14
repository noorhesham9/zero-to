// Renderer availability state machine (Phase 02.3). Pure, no three.js: it lives in the initial
// bundle so the shell can decide whether to load the renderer at all.
//
//   dormant ──activate──▶ loading ──runtime-loaded──▶ initializing ──renderer-ready──▶ ready
//      │                     │                            │                             │
//      │              runtime-failed               renderer-failed                context-lost
//      ▼                     ▼                            ▼                             ▼
//  unsupported            failed ◀────────────────── failed ◀──restore-timeout── context-lost
//                            │        (or loss limit)                               │
//                          retry (bounded) ──▶ loading / initializing    context-restored ──▶ ready
//
//   any state ──shutdown──▶ shutdown (final)
//
// Policy (RENDERER_POLICY): a bounded number of initialization attempts (one automatic plus one
// manual retry), a bounded number of context losses per page load, and a restore timeout. When
// a bound is reached the site stays DOM-only; nothing retries in a loop.

export type RendererStatus =
  | "dormant"
  | "unsupported"
  | "loading"
  | "initializing"
  | "ready"
  | "context-lost"
  | "failed"
  | "shutdown";

export type RendererEvent =
  | { type: "activate"; webgl2Api: boolean }
  | { type: "runtime-loaded" }
  | { type: "runtime-failed"; error: string }
  | { type: "renderer-ready" }
  | { type: "renderer-failed"; error: string }
  | { type: "context-lost" }
  | { type: "context-restored" }
  | { type: "restore-timeout" }
  | { type: "renderer-released" }
  | { type: "retry" }
  | { type: "shutdown" };

export interface RendererPolicy {
  /** Initialization attempts per page load (the first one included). */
  maxInitAttempts: number;
  /** Context losses tolerated per page load; the next loss makes the renderer fail. */
  maxContextLosses: number;
  /** How long to wait for webglcontextrestored before falling back to DOM-only. */
  restoreTimeoutMs: number;
}

export const RENDERER_POLICY: RendererPolicy = Object.freeze({
  maxInitAttempts: 2,
  maxContextLosses: 3,
  restoreTimeoutMs: 5000,
});

export interface RendererState {
  status: RendererStatus;
  /** Whether the runtime module has been loaded (it is cached after the first success). */
  runtimeLoaded: boolean;
  initAttempts: number;
  contextLosses: number;
  contextRestores: number;
  /** A previous renderer has not finished releasing its context yet. */
  releasePending: boolean;
  error: string | null;
}

export const initialRendererState: RendererState = Object.freeze({
  status: "dormant",
  runtimeLoaded: false,
  initAttempts: 0,
  contextLosses: 0,
  contextRestores: 0,
  releasePending: false,
  error: null,
});

/** Whether the shell should keep the renderer runtime (and its Canvas) mounted. */
export const isRendererMounted = (state: RendererState) =>
  state.status === "initializing" || state.status === "ready" || state.status === "context-lost";

/**
 * What the DOM may assume about the shared canvas (Phase 02.4A).
 *   live      the renderer is ready and its context is valid: the canvas is shown and scene windows
 *             are transparent so the scene shows through.
 *   fallback  every other status (dormant, unsupported, loading, initializing, context-lost — also
 *             while restoration is pending —, failed, shutdown): the canvas is hidden and scene
 *             windows paint their own theme background (light or dark), so text keeps its contrast.
 * Hiding a lost canvas is required, not cosmetic: Chromium composites a WebGL canvas whose context
 * is lost as opaque white as soon as anything repaints it (PHASE-02.4A-ROOT-CAUSE-REPORT.md).
 */
export type SceneVisual = "live" | "fallback";
export const sceneVisualOf = (state: RendererState): SceneVisual => (state.status === "ready" ? "live" : "fallback");

export const canRetry = (state: RendererState, policy: RendererPolicy = RENDERER_POLICY) =>
  state.status === "failed" && state.initAttempts < policy.maxInitAttempts && state.contextLosses <= policy.maxContextLosses;

export function rendererReducer(state: RendererState, event: RendererEvent, policy: RendererPolicy = RENDERER_POLICY): RendererState {
  if (state.status === "shutdown") return state;
  switch (event.type) {
    case "activate":
      if (state.status !== "dormant") return state;
      if (!event.webgl2Api) return { ...state, status: "unsupported", error: "WebGL2 API not available" };
      return state.runtimeLoaded
        ? { ...state, status: "initializing", initAttempts: state.initAttempts + 1 }
        : { ...state, status: "loading" };
    case "runtime-loaded":
      if (state.status !== "loading") return state.runtimeLoaded ? state : { ...state, runtimeLoaded: true };
      return { ...state, runtimeLoaded: true, status: "initializing", initAttempts: state.initAttempts + 1 };
    case "runtime-failed":
      if (state.status !== "loading") return state;
      return { ...state, status: "failed", initAttempts: state.initAttempts + 1, error: event.error };
    case "renderer-ready":
      if (state.status !== "initializing") return state;
      return { ...state, status: "ready", error: null };
    case "renderer-failed":
      if (!isRendererMounted(state)) return state;
      return { ...state, status: "failed", releasePending: true, error: event.error };
    case "context-lost": {
      if (state.status !== "ready" && state.status !== "initializing") return state;
      const contextLosses = state.contextLosses + 1;
      if (contextLosses > policy.maxContextLosses) {
        return { ...state, contextLosses, status: "failed", releasePending: true, error: "WebGL context lost too often" };
      }
      return { ...state, contextLosses, status: "context-lost" };
    }
    case "context-restored":
      if (state.status !== "context-lost") return state;
      return { ...state, status: "ready", contextRestores: state.contextRestores + 1, error: null };
    case "restore-timeout":
      if (state.status !== "context-lost") return state;
      return { ...state, status: "failed", releasePending: true, error: "WebGL context was not restored" };
    case "renderer-released":
      return { ...state, releasePending: false };
    case "retry":
      if (!canRetry(state, policy) || state.releasePending) return state;
      return state.runtimeLoaded
        ? { ...state, status: "initializing", initAttempts: state.initAttempts + 1, error: null }
        : { ...state, status: "loading", error: null };
    case "shutdown":
      return { ...state, status: "shutdown", releasePending: isRendererMounted(state) || state.releasePending };
    default:
      return state;
  }
}

/** Minimal observable store around the reducer (useSyncExternalStore compatible). */
export class RendererController {
  private state: RendererState = initialRendererState;
  private readonly listeners = new Set<() => void>();
  readonly history: Array<{ event: RendererEvent["type"]; status: RendererStatus }> = [];

  constructor(private readonly policy: RendererPolicy = RENDERER_POLICY) {}

  dispatch = (event: RendererEvent): RendererState => {
    const next = rendererReducer(this.state, event, this.policy);
    this.history.push({ event: event.type, status: next.status });
    if (this.history.length > 200) this.history.shift();
    if (next !== this.state) {
      this.state = next;
      for (const listener of this.listeners) listener();
    }
    return next;
  };

  getState = (): RendererState => this.state;

  getPolicy = (): RendererPolicy => this.policy;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
}

/** The application's controller (one per page load). */
export const rendererController = new RendererController();
