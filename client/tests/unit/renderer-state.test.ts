import { describe, expect, it, vi } from "vitest";
import {
  RENDERER_POLICY,
  RendererController,
  canRetry,
  initialRendererState,
  isRendererMounted,
  rendererReducer,
  sceneVisualOf,
  type RendererEvent,
  type RendererState,
} from "../../src/experience/rendering/rendererState";
import { hasWebGL2Api } from "../../src/experience/rendering/capability";

const run = (events: RendererEvent[], state: RendererState = initialRendererState) => events.reduce((s, e) => rendererReducer(s, e), state);
const ready = () => run([{ type: "activate", webgl2Api: true }, { type: "runtime-loaded" }, { type: "renderer-ready" }]);

describe("renderer state machine", () => {
  it("starts dormant and unmounted", () => {
    expect(initialRendererState.status).toBe("dormant");
    expect(isRendererMounted(initialRendererState)).toBe(false);
  });

  it("goes dormant → loading → initializing → ready", () => {
    const loading = run([{ type: "activate", webgl2Api: true }]);
    expect(loading.status).toBe("loading");
    expect(isRendererMounted(loading)).toBe(false);
    const initializing = rendererReducer(loading, { type: "runtime-loaded" });
    expect(initializing).toMatchObject({ status: "initializing", runtimeLoaded: true, initAttempts: 1 });
    expect(isRendererMounted(initializing)).toBe(true);
    expect(rendererReducer(initializing, { type: "renderer-ready" }).status).toBe("ready");
  });

  it("stays DOM-only without the WebGL 2 API and never loads the runtime", () => {
    const state = run([{ type: "activate", webgl2Api: false }, { type: "runtime-loaded" }]);
    expect(state.status).toBe("unsupported");
    expect(isRendererMounted(state)).toBe(false);
    expect(canRetry(state)).toBe(false);
  });

  it("an initialization failure is retried at most once, and only after the context was released", () => {
    const failed = run([{ type: "activate", webgl2Api: true }, { type: "runtime-loaded" }, { type: "renderer-failed", error: "no context" }]);
    expect(failed).toMatchObject({ status: "failed", releasePending: true, error: "no context" });
    expect(isRendererMounted(failed)).toBe(false);
    expect(rendererReducer(failed, { type: "retry" }).status).toBe("failed"); // still releasing
    const released = rendererReducer(failed, { type: "renderer-released" });
    const retried = rendererReducer(released, { type: "retry" });
    expect(retried).toMatchObject({ status: "initializing", initAttempts: 2 });
    const failedAgain = run([{ type: "renderer-failed", error: "again" }, { type: "renderer-released" }], retried);
    expect(canRetry(failedAgain)).toBe(false);
    expect(rendererReducer(failedAgain, { type: "retry" }).status).toBe("failed");
  });

  it("a failed runtime import can be retried by importing again", () => {
    const failed = run([{ type: "activate", webgl2Api: true }, { type: "runtime-failed", error: "chunk 404" }]);
    expect(failed).toMatchObject({ status: "failed", runtimeLoaded: false, initAttempts: 1 });
    expect(rendererReducer(failed, { type: "retry" }).status).toBe("loading");
  });

  it("handles context loss and restoration", () => {
    const lost = rendererReducer(ready(), { type: "context-lost" });
    expect(lost).toMatchObject({ status: "context-lost", contextLosses: 1 });
    expect(isRendererMounted(lost)).toBe(true); // the canvas stays so the context can be restored
    expect(rendererReducer(lost, { type: "context-restored" })).toMatchObject({ status: "ready", contextRestores: 1 });
  });

  it("falls back to DOM-only when the context is not restored in time", () => {
    const state = run([{ type: "context-lost" }, { type: "restore-timeout" }], ready());
    expect(state).toMatchObject({ status: "failed", releasePending: true });
    expect(isRendererMounted(state)).toBe(false);
  });

  it("bounds the number of context losses", () => {
    let state = ready();
    for (let i = 0; i < RENDERER_POLICY.maxContextLosses; i += 1) {
      state = run([{ type: "context-lost" }, { type: "context-restored" }], state);
      expect(state.status).toBe("ready");
    }
    state = rendererReducer(state, { type: "context-lost" });
    expect(state).toMatchObject({ status: "failed", contextLosses: RENDERER_POLICY.maxContextLosses + 1 });
    expect(canRetry(rendererReducer(state, { type: "renderer-released" }))).toBe(false);
  });

  it("ignores events that do not apply to the current state", () => {
    const state = ready();
    expect(rendererReducer(state, { type: "context-restored" })).toBe(state);
    expect(rendererReducer(state, { type: "restore-timeout" })).toBe(state);
    expect(rendererReducer(state, { type: "activate", webgl2Api: true })).toBe(state);
  });

  it("shutdown is final", () => {
    const shut = rendererReducer(ready(), { type: "shutdown" });
    expect(shut).toMatchObject({ status: "shutdown", releasePending: true });
    expect(rendererReducer(shut, { type: "retry" })).toBe(shut);
    expect(rendererReducer(shut, { type: "activate", webgl2Api: true })).toBe(shut);
    expect(isRendererMounted(shut)).toBe(false);
  });

  it("the controller notifies only on real changes", () => {
    const controller = new RendererController();
    const listener = vi.fn();
    controller.subscribe(listener);
    controller.dispatch({ type: "context-restored" });
    expect(listener).not.toHaveBeenCalled();
    controller.dispatch({ type: "activate", webgl2Api: true });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(controller.history.map((h) => h.status)).toEqual(["dormant", "loading"]);
  });

  it("detects the WebGL 2 API without creating a context", () => {
    expect(hasWebGL2Api({} as typeof globalThis)).toBe(false);
    expect(hasWebGL2Api({ WebGL2RenderingContext: function WebGL2RenderingContext() {} } as unknown as typeof globalThis)).toBe(true);
  });
});

// Phase 02.4A: the DOM shows the shared canvas (and makes scene windows transparent) only while the
// renderer is live. Every other state is a fallback in which the canvas is hidden — a lost WebGL
// canvas composites as opaque white in Chromium once repainted.
describe("scene visual state (Phase 02.4A)", () => {
  it("is live only while the renderer is ready", () => {
    expect(sceneVisualOf(initialRendererState)).toBe("fallback"); // dormant
    expect(sceneVisualOf(run([{ type: "activate", webgl2Api: false }]))).toBe("fallback"); // unsupported
    const loading = run([{ type: "activate", webgl2Api: true }]);
    expect(sceneVisualOf(loading)).toBe("fallback");
    const initializing = rendererReducer(loading, { type: "runtime-loaded" });
    expect(sceneVisualOf(initializing)).toBe("fallback");
    expect(sceneVisualOf(rendererReducer(loading, { type: "runtime-failed", error: "chunk" }))).toBe("fallback");
    expect(sceneVisualOf(rendererReducer(initializing, { type: "renderer-failed", error: "null context" }))).toBe("fallback");
    expect(sceneVisualOf(ready())).toBe("live");
  });

  it("falls back for the whole context loss and returns to live only on restoration", () => {
    const lost = rendererReducer(ready(), { type: "context-lost" });
    expect(lost.status).toBe("context-lost");
    expect(sceneVisualOf(lost)).toBe("fallback"); // restoration pending
    expect(sceneVisualOf(rendererReducer(lost, { type: "context-restored" }))).toBe("live");
    expect(sceneVisualOf(rendererReducer(lost, { type: "restore-timeout" }))).toBe("fallback");
    expect(sceneVisualOf(rendererReducer(ready(), { type: "shutdown" }))).toBe("fallback");
  });

  it("covers every renderer status explicitly", () => {
    const statuses = ["dormant", "unsupported", "loading", "initializing", "ready", "context-lost", "failed", "shutdown"] as const;
    const visual = Object.fromEntries(statuses.map((status) => [status, sceneVisualOf({ ...initialRendererState, status })]));
    expect(visual).toEqual({ dormant: "fallback", unsupported: "fallback", loading: "fallback", initializing: "fallback", ready: "live", "context-lost": "fallback", failed: "fallback", shutdown: "fallback" });
  });
});
