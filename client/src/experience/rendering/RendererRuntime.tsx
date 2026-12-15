// Shared persistent renderer runtime (Phase 02.3). LAZY CHUNK: this module and everything it
// imports (three.js, React Three Fiber, the Scene Director) is loaded only through
// runtimeLoader.ts, when a registered scene is requested.
//
// Ownership: SceneHost (shell, persistent layout route) mounts <RendererRuntime> once inside
// #scene-host. RendererRuntime owns exactly one <canvas>, one React Three Fiber root, one
// WebGLRenderer (one WebGL 2 context), one camera and one Scene Director for its lifetime.
// Route changes only change the `requestedScene` prop: the canvas, renderer and context persist.
// They are recreated only after a failure + explicit retry, or after a page reload.
//
// StrictMode: development mounts effects twice (setup → cleanup → setup). The session is keyed
// by the canvas element and its teardown is deferred by one task, so the immediate re-setup
// reuses it: StrictMode never creates a second renderer (verified in the dev-server browser test).

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { AmbientLight, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, SphereGeometry, WebGLRenderer } from "three";
import { createRoot, extend, invalidate as invalidateRoots, unmountComponentAtNode, useFrame, useThree, type ReconcilerRoot, type RootState } from "@react-three/fiber";
import { applyCamera, resetCamera, resolveCamera, updateCameraAspect, DEFAULT_CAMERA } from "../camera/cameraFoundation";
import { SceneDirector, type ActiveScene } from "../scenes/SceneDirector";
import { sceneRegistry } from "../scenes/SceneRegistry";
import type { SceneId } from "../scenes/contracts";
import { resourceLedger, sharedResources } from "../resources/ResourceScope";
import { assetManager } from "../assets/assetRuntime";
import { frameSampler, qualityController, reportRendererBackend } from "../quality/qualityRuntime";
import { DemandStream } from "./demandStream";
import { probeDisplayCadence, type CadenceProbeResult } from "../quality/cadenceProbe";
import { effectivePixelRatio } from "../quality/profiles";
import { COLOR_MANAGEMENT, DPR_RANGE, RENDERER_PARAMETERS } from "./rendererConfig";
import type { RendererController } from "./rendererState";
import { getRenderBridge, motionClockFrame, setRenderBridge } from "./renderBridge";
import {
  DIAGNOSTICS_GLOBAL,
  directorSnapshotStore,
  lifecycleLog,
  recordLifecycleEvent,
  renderCounters,
  type RenderDiagnosticsApi,
  type RendererIdentity,
} from "../diagnostics/renderDiagnostics";

// Only the classes used declaratively are registered with React Three Fiber.
extend({ Group, Mesh, AmbientLight, DirectionalLight, SphereGeometry, MeshBasicMaterial, MeshStandardMaterial });

export interface RendererRuntimeProps {
  requestedScene: SceneId | null;
  controller: RendererController;
}

type FrameloopMode = "always" | "demand" | "never";

const identityOf = new WeakMap<object, number>();
const serial = { canvas: 0, renderer: 0, context: 0 };
const idFor = (object: object, kind: keyof typeof serial) => {
  let id = identityOf.get(object);
  if (id === undefined) {
    id = ++serial[kind];
    identityOf.set(object, id);
  }
  return id;
};

/**
 * Diagnostics-only override of the restoration timeout (?restoreTimeoutMs=…), so slow test machines
 * can inspect the context-lost state for longer. Removed from the normal production build.
 */
function diagnosticRestoreTimeoutMs(): number | null {
  if (!(import.meta.env.DEV || import.meta.env.MODE === "diagnostics")) return null;
  const value = Number(new URLSearchParams(window.location.search).get("restoreTimeoutMs"));
  return Number.isFinite(value) && value > 0 ? value : null;
}

class RuntimeSession {
  readonly director: SceneDirector;
  readonly camera = new PerspectiveCamera(DEFAULT_CAMERA.fov, 1, DEFAULT_CAMERA.near, DEFAULT_CAMERA.far);
  renderer: WebGLRenderer | null = null;
  /** Cached at creation: getExtension() returns null once the context is lost. */
  loseContextExtension: WEBGL_lose_context | null = null;
  root: ReconcilerRoot<HTMLCanvasElement> | null = null;
  identity: RendererIdentity = { canvasId: null, rendererId: null, contextId: null };
  teardownTimer: ReturnType<typeof setTimeout> | null = null;
  getState: (() => RootState) | null = null;
  contextLost = false;
  hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
  reducedMotion = false;
  frameloop: FrameloopMode = "demand";
  /** Phase 02.6: a sustained invalidation arrived since the last rendered frame (Gate B). */
  sustainedPending = false;
  readonly demandStream = new DemandStream();
  /** Phase 02.6: CPU-side time of the last draw call (render submission, not GPU execution). */
  lastDrawCpuMs: number | null = null;
  cadenceProbe: CadenceProbeResult | null = null;
  private cancelProbe: (() => void) | null = null;
  private restoreTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly cleanups: Array<() => void> = [];
  private size = { width: 0, height: 0 };
  private disposed = false;

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly controller: RendererController,
  ) {
    // React Three Fiber leaves a `manual` camera alone: the camera foundation owns aspect and projection.
    (this.camera as PerspectiveCamera & { manual?: boolean }).manual = true;
    applyCamera(this.camera, DEFAULT_CAMERA);
    this.director = new SceneDirector({
      registry: sceneRegistry,
      ledger: resourceLedger,
      shared: sharedResources,
      onEvent: recordLifecycleEvent,
      // Phase 02.5: scenes load assets through leases bound to their request scope, and pick
      // variants for the effective quality tier.
      assets: assetManager,
      qualityTier: () => qualityController.getSnapshot().profile.assetTier,
      hooks: {
        invalidate: () => this.invalidate(),
        isReducedMotion: () => this.reducedMotion,
        onActivate: (scene) => this.activate(scene),
        onDeactivate: () => this.deactivate(),
      },
    });
    const unsubscribe = this.director.subscribe(() => directorSnapshotStore.set(this.director.getSnapshot()));
    this.cleanups.push(unsubscribe);
    directorSnapshotStore.set(this.director.getSnapshot());
  }

  /** Create the renderer and the R3F root. Throws when WebGL 2 cannot be initialized. */
  start() {
    const startedAt = performance.now();
    const host = this.canvas.parentElement;
    const rect = host?.getBoundingClientRect();
    this.size = { width: Math.round(rect?.width ?? 0), height: Math.round(rect?.height ?? 0) };
    updateCameraAspect(this.camera, this.size.width, this.size.height);
    this.identity.canvasId = idFor(this.canvas, "canvas");

    const root = createRoot(this.canvas);
    this.root = root;
    try {
      root.configure({
        gl: (canvas) => {
          const renderer = new WebGLRenderer({ ...RENDERER_PARAMETERS, canvas: canvas as HTMLCanvasElement });
          renderCounters.rendererCreations += 1;
          this.renderer = renderer;
          this.identity.rendererId = idFor(renderer, "renderer");
          this.identity.contextId = idFor(renderer.getContext(), "context");
          this.loseContextExtension = renderer.getContext().getExtension("WEBGL_lose_context");
          // Phase 02.5: the context is lost BEFORE the browser dispatches webglcontextlost, and a frame
          // can still run in between. If that frame must compile a new program (for example right
          // after an environment map was applied), three.js throws (getProgramInfoLog() is null on a
          // lost context). Nothing can be drawn on a lost context anyway, so skip the draw.
          const draw = renderer.render.bind(renderer);
          const glContext = renderer.getContext();
          renderer.render = (scene, camera) => {
            if (glContext.isContextLost()) {
              renderCounters.lostContextDrawsSkipped += 1;
              return;
            }
            // Phase 02.6: two timestamps per draw, no GPU synchronization (no gl.finish/readPixels).
            const drawStart = performance.now();
            draw(scene, camera);
            this.lastDrawCpuMs = performance.now() - drawStart;
          };
          // Phase 02.5: the Asset Manager uses this same renderer (KTX2 support detection, PMREM).
          assetManager.attachRenderer(renderer);
          const gl = renderer.getContext();
          const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
          reportRendererBackend(String(debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)));
          return renderer;
        },
        camera: this.camera,
        size: { width: this.size.width, height: this.size.height, top: 0, left: 0, updateStyle: false },
        dpr: [DPR_RANGE[0], DPR_RANGE[1]],
        frameloop: "demand",
        flat: COLOR_MANAGEMENT.flat,
        linear: COLOR_MANAGEMENT.linear,
        shadows: false,
      });
    } catch (error) {
      this.root = null;
      // Release the half-created root (R3F removes it after its unmount delay).
      unmountComponentAtNode(this.canvas, () => this.controller.dispatch({ type: "renderer-released" }));
      throw error;
    }
    renderCounters.rendererInitMs = Math.round(performance.now() - startedAt);
    root.render(<SceneStage session={this} />);
    this.listen();
    this.probeCadence();
    // Phase 02.5: quality changes adjust the drawing-buffer pixel ratio of THIS renderer. Nothing is
    // recreated: no new canvas, renderer or context.
    this.cleanups.push(qualityController.subscribe(() => this.applyQuality()));
    // Phase 02.4: let motion code request frames and see availability without importing the runtime.
    setRenderBridge({
      invalidate: () => this.invalidate(),
      isAvailable: () => this.renderer !== null && !this.contextLost && !this.disposed,
      director: this.director,
    });
  }

  /** Phase 02.6: one bounded display-cadence probe per renderer, while the document is visible. */
  private probeCadence() {
    if (this.cadenceProbe || this.cancelProbe || this.disposed || this.hidden || typeof requestAnimationFrame !== "function") return;
    this.cancelProbe = probeDisplayCadence((result) => {
      this.cancelProbe = null;
      this.cadenceProbe = result;
      frameSampler.seedCadence(result.refreshMs);
    });
  }

  private listen() {
    const onLost = (event: Event) => {
      event.preventDefault(); // allow restoration (three.js also calls preventDefault)
      renderCounters.contextLostEvents += 1;
      this.contextLost = true;
      this.clearRestoreTimer();
      assetManager.contextLost();
      frameSampler.reset("context-lost");
      qualityController.interrupt();
      const next = this.controller.dispatch({ type: "context-lost" });
      this.director.suspend("webglcontextlost");
      this.applyFrameloop();
      if (next.status === "context-lost") {
        this.restoreTimer = setTimeout(() => {
          this.restoreTimer = null;
          this.controller.dispatch({ type: "restore-timeout" });
        }, diagnosticRestoreTimeoutMs() ?? this.controller.getPolicy().restoreTimeoutMs);
      }
    };
    const onRestored = () => {
      renderCounters.contextRestoredEvents += 1;
      this.clearRestoreTimer();
      this.contextLost = false;
      const next = this.controller.dispatch({ type: "context-restored" });
      if (next.status !== "ready") return;
      // three.js has re-initialized its GL state in its own listener (registered first).
      this.identity.contextId = this.renderer ? idFor(this.renderer.getContext(), "context") : null;
      // GPU-only asset data (PMREM) becomes stale and is rebuilt when the scene prepares again.
      assetManager.contextRestored();
      frameSampler.reset("context-restored");
      this.director.resume();
      this.applyFrameloop();
      this.invalidate();
    };
    this.canvas.addEventListener("webglcontextlost", onLost);
    this.canvas.addEventListener("webglcontextrestored", onRestored);
    this.cleanups.push(() => {
      this.canvas.removeEventListener("webglcontextlost", onLost);
      this.canvas.removeEventListener("webglcontextrestored", onRestored);
    });

    const onVisibility = () => {
      this.hidden = document.visibilityState === "hidden";
      if (this.hidden) {
        this.cancelProbe?.();
        this.cancelProbe = null;
      } else this.probeCadence();
      frameSampler.reset("visibility");
      qualityController.interrupt();
      this.applyFrameloop();
    };
    document.addEventListener("visibilitychange", onVisibility);
    this.cleanups.push(() => document.removeEventListener("visibilitychange", onVisibility));

    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (motionQuery) {
      this.reducedMotion = motionQuery.matches;
      const onMotion = () => {
        this.reducedMotion = motionQuery.matches;
        this.applyFrameloop();
      };
      motionQuery.addEventListener("change", onMotion);
      this.cleanups.push(() => motionQuery.removeEventListener("change", onMotion));
    }

    const host = this.canvas.parentElement;
    if (host && typeof ResizeObserver === "function") {
      const observer = new ResizeObserver(() => this.resize());
      observer.observe(host);
      this.cleanups.push(() => observer.disconnect());
    }
  }

  private resize() {
    const host = this.canvas.parentElement;
    if (!host || !this.root) return;
    const rect = host.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    if (width === this.size.width && height === this.size.height) return;
    this.size = { width, height };
    frameSampler.reset("resize");
    qualityController.interrupt();
    this.getState?.().setSize(width, height, false, 0, 0);
    updateCameraAspect(this.camera, width, height);
    this.invalidate();
  }

  bindStore(getState: () => RootState) {
    this.getState = getState;
    // Phase 02.6: scene Views invalidate through the store's invalidate (useThree). Route it through
    // the stream detector so their motion is recognised as well; the frame request itself is R3F's.
    const state = getState();
    const storeInvalidate = state.invalidate as RootState["invalidate"] & { ztWrapped?: boolean };
    if (!storeInvalidate.ztWrapped) {
      const wrapped = ((frames?: number) => {
        if (!this.contextLost && !this.disposed) this.noteInvalidation();
        storeInvalidate(frames);
      }) as RootState["invalidate"] & { ztWrapped?: boolean };
      wrapped.ztWrapped = true;
      state.set({ invalidate: wrapped });
    }
    this.applyQuality();
    this.applyFrameloop();
    this.invalidate();
  }

  /** Apply the effective quality: drawing-buffer pixel ratio only (renderer, canvas, context persist). */
  applyQuality() {
    const state = this.getState?.();
    if (!state || this.disposed) return;
    const snapshot = qualityController.getSnapshot();
    const dpr = effectivePixelRatio(snapshot.profile, window.devicePixelRatio || 1, snapshot.renderScale);
    if (state.viewport.dpr !== dpr) {
      state.setDpr(dpr);
      renderCounters.qualityApplications += 1;
      frameSampler.reset("quality-change");
      qualityController.interrupt();
    }
    this.invalidate();
  }

  private activate(scene: ActiveScene) {
    applyCamera(this.camera, resolveCamera(scene.prepared.camera));
    updateCameraAspect(this.camera, this.size.width, this.size.height);
    renderCounters.lastActivationMs = Math.round(performance.now());
    this.applyFrameloop();
  }

  private deactivate() {
    resetCamera(this.camera);
    updateCameraAspect(this.camera, this.size.width, this.size.height);
    this.applyFrameloop();
  }

  /** One loop owner (React Three Fiber); this only selects its mode. */
  applyFrameloop() {
    const active = this.director.getActive();
    const wantsContinuous = active?.prepared.frameMode === "continuous" && !this.reducedMotion;
    const mode: FrameloopMode = this.contextLost || this.hidden || this.disposed ? "never" : wantsContinuous ? "always" : "demand";
    this.frameloop = mode;
    const state = this.getState?.();
    if (state && state.frameloop !== mode) state.setFrameloop(mode);
    if (mode !== "never") this.invalidate();
  }

  /** Every invalidation (session and scene Views) passes here: is it part of a sustained stream? */
  noteInvalidation() {
    if (this.demandStream.note(motionClockFrame(), performance.now())) this.sustainedPending = true;
  }

  invalidate() {
    if (this.contextLost || this.disposed || !this.getState) return;
    renderCounters.invalidations += 1;
    this.noteInvalidation();
    invalidateRoots(this.getState());
  }

  private clearRestoreTimer() {
    if (this.restoreTimer !== null) clearTimeout(this.restoreTimer);
    this.restoreTimer = null;
  }

  /** Final shutdown of this renderer: scenes, listeners, R3F root, renderer and context. */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (getRenderBridge()?.director === this.director) setRenderBridge(null);
    if (this.renderer) assetManager.detachRenderer(this.renderer);
    this.clearRestoreTimer();
    this.cancelProbe?.();
    this.cancelProbe = null;
    this.director.shutdown();
    directorSnapshotStore.set(this.director.getSnapshot());
    for (const cleanup of this.cleanups.splice(0)) cleanup();
    if (this.root) {
      this.root = null;
      // R3F unmounts the tree, then (after its internal 500 ms delay) disposes render lists,
      // forces context loss (releasing the GPU context) and disposes the renderer.
      unmountComponentAtNode(this.canvas, () => this.controller.dispatch({ type: "renderer-released" }));
    }
  }
}

const sessions = new WeakMap<HTMLCanvasElement, RuntimeSession>();

function SceneStage({ session }: { session: RuntimeSession }) {
  const director = session.director;
  const snapshot = useSyncExternalStore(director.subscribe, director.getSnapshot);
  const getState = useThree((state) => state.get);

  useLayoutEffect(() => session.bindStore(getState), [session, getState]);
  useLayoutEffect(() => director.attachView(), [director]);
  // After React has removed a retired scene from the scene graph, its resources can be disposed.
  useLayoutEffect(() => director.viewCommitted(), [director, snapshot.activeToken]);

  useFrame((state, delta) => {
    renderCounters.frames += 1;
    // Phase 02.5: frame-time samples come from this one loop. Phase 02.6 (Gate B): also from a
    // demand-rendered scene while the motion clock requests frames on consecutive ticks; any other
    // demand frame (isolated or sparse invalidation) pauses sampling, so idle time is never a sample.
    const sustained = session.sustainedPending;
    session.sustainedPending = false;
    if (session.frameloop === "always") frameSampler.frame(performance.now(), { source: "continuous", cpuMs: session.lastDrawCpuMs ?? undefined });
    else if (sustained) {
      renderCounters.activeDemandFrames += 1;
      frameSampler.frame(performance.now(), { source: "active-demand", cpuMs: session.lastDrawCpuMs ?? undefined });
      // Keep R3F's demand loop alive for the next display frame (see demandStream.ts). Called inside
      // useFrame, R3F's own invalidate requests exactly one more frame; it bypasses the detector.
      invalidateRoots(state);
      renderCounters.demandKeepAlives += 1;
    } else frameSampler.pause("demand-idle");
    const active = director.getActive();
    active?.prepared.update?.({ delta, elapsed: state.clock.elapsedTime, invalidate: () => session.invalidate() });
  });

  const active = director.getActive();
  if (!active || active.token !== snapshot.activeToken) return null;
  const View = active.prepared.View;
  return (
    <group key={active.token} name={`scene:${active.id}`}>
      <View reducedMotion={session.reducedMotion} />
    </group>
  );
}

export function RendererRuntime({ requestedScene, controller }: RendererRuntimeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<RuntimeSession | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let session = sessions.get(canvas);
    if (session) {
      // StrictMode re-setup: keep the existing renderer.
      if (session.teardownTimer !== null) clearTimeout(session.teardownTimer);
      session.teardownTimer = null;
    } else {
      renderCounters.canvasElementsCreated += 1;
      session = new RuntimeSession(canvas, controller);
      try {
        session.start();
      } catch (error) {
        controller.dispatch({ type: "renderer-failed", error: error instanceof Error ? error.message : String(error) });
        return;
      }
      sessions.set(canvas, session);
      controller.dispatch({ type: "renderer-ready" });
    }
    sessionRef.current = session;
    const current = session;
    // Diagnostics stay readable after shutdown (final counters); a new session replaces them.
    installDiagnostics(current);
    return () => {
      sessionRef.current = null;
      current.teardownTimer = setTimeout(() => {
        sessions.delete(canvas);
        current.dispose();
      }, 0);
    };
  }, [controller]);

  useEffect(() => {
    sessionRef.current?.director.request(requestedScene);
  }, [requestedScene]);

  return <canvas ref={canvasRef} className="scene-canvas" data-scene-canvas="" />;
}

export type RendererRuntimeModule = { RendererRuntime: typeof RendererRuntime };

/** Diagnostics exposure; removed from the normal production build. */
function installDiagnostics(session: RuntimeSession): void {
  if (!(import.meta.env.DEV || import.meta.env.MODE === "diagnostics")) return;
  const api: RenderDiagnosticsApi = {
    snapshot: () => {
      const renderer = session.renderer;
      const gl = renderer?.getContext() ?? null;
      const state = session.getState?.();
      const debugInfo = gl?.getExtension("WEBGL_debug_renderer_info");
      return {
        renderer: session.controller.getState(),
        director: session.director.getSnapshot(),
        identity: { ...session.identity },
        counters: { ...renderCounters },
        frameloop: state?.frameloop ?? null,
        canvas: renderer
          ? {
              width: session.canvas.width,
              height: session.canvas.height,
              cssWidth: session.canvas.clientWidth,
              cssHeight: session.canvas.clientHeight,
              dpr: renderer.getPixelRatio(),
            }
          : null,
        camera: {
          aspect: session.camera.aspect,
          fov: session.camera.fov,
          position: [session.camera.position.x, session.camera.position.y, session.camera.position.z],
        },
        memory: renderer ? { ...renderer.info.memory } : null,
        render: renderer ? { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, frame: renderer.info.render.frame } : null,
        programs: renderer?.info.programs?.length ?? null,
        programKeys: renderer?.info.programs?.map((program) => `${program.name}#${program.usedTimes}`) ?? null,
        ledger: resourceLedger.snapshot(),
        sharedResources: sharedResources.size,
        contextLost: gl ? gl.isContextLost() : null,
        backend: gl
          ? {
              version: String(gl.getParameter(gl.VERSION)),
              renderer: String(debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)),
            }
          : null,
        cadenceProbe: session.cadenceProbe ? { ...session.cadenceProbe } : null,
        lastDrawCpuMs: session.lastDrawCpuMs,
        sampler: {
          frames: frameSampler.stats.frames,
          accepted: frameSampler.stats.accepted,
          pauses: frameSampler.stats.pauses,
          acceptedBySource: { ...frameSampler.stats.acceptedBySource },
          resets: { ...frameSampler.stats.resets },
          cadenceMs: frameSampler.cadenceMs,
          lastWindow: frameSampler.lastWindow,
        },
      };
    },
    events: () => lifecycleLog.slice(),
    sample: (x, y) => {
      const renderer = session.renderer;
      const state = session.getState?.();
      if (!renderer || !state || session.contextLost) return null;
      renderer.render(state.scene, state.camera);
      const gl = renderer.getContext();
      const px = Math.min(gl.drawingBufferWidth - 1, Math.max(0, Math.floor(x * gl.drawingBufferWidth)));
      const py = Math.min(gl.drawingBufferHeight - 1, Math.max(0, Math.floor((1 - y) * gl.drawingBufferHeight)));
      const pixel = new Uint8Array(4);
      gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return [pixel[0], pixel[1], pixel[2], pixel[3]];
    },
    invalidate: () => session.invalidate(),
    loseContext: () => {
      if (!session.loseContextExtension) return false;
      session.loseContextExtension.loseContext();
      return true;
    },
    /**
     * Phase 02.5 regression probe: lose the context and, in the same task (before the browser can
     * dispatch webglcontextlost), draw a material that needs a NEW shader program. Returns the
     * number of skipped draws, or throws if the renderer tried to compile on the lost context.
     */
    loseContextAndDrawNewProgram: () => {
      if (!session.loseContextExtension || !session.renderer) return null;
      session.loseContextExtension.loseContext();
      const probe = new Group();
      const material = new MeshBasicMaterial({ color: 0xff00ff });
      material.defines = { ZT_LOST_CONTEXT_PROBE: String(performance.now()) };
      const geometry = new SphereGeometry(0.1, 4, 2);
      probe.add(new Mesh(geometry, material));
      try {
        session.renderer.render(probe, session.camera);
      } finally {
        geometry.dispose();
        material.dispose();
      }
      return renderCounters.lostContextDrawsSkipped;
    },
    restoreContext: () => {
      if (!session.loseContextExtension) return false;
      session.loseContextExtension.restoreContext();
      return true;
    },
    request: (id) => session.director.request(id),
    retryFailed: () => session.director.retryFailed(),
  };
  (window as unknown as Record<string, unknown>)[DIAGNOSTICS_GLOBAL] = api;
}
