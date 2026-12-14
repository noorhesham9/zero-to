import { useEffect, useState, useSyncExternalStore } from "react";
import { useMatches } from "react-router-dom";
import { sceneRegistry } from "../../experience/scenes/SceneRegistry";
import { sceneForMatches } from "../../experience/scenes/routeScenes";
import { isRendererMounted, rendererController, sceneVisualOf } from "../../experience/rendering/rendererState";
import { hasWebGL2Api } from "../../experience/rendering/capability";
import { loadRendererRuntime } from "../../experience/rendering/runtimeLoader";
import type { RendererRuntimeModule } from "../../experience/rendering/RendererRuntime";

// Shell-owned scene layer (Phase 02.2 boundary, renderer integration Phase 02.3).
//
// A fixed, full-viewport element behind the semantic DOM. It takes no layout space, never
// receives pointer events and is hidden from assistive technology. It is part of the persistent
// AppShell, so whatever it mounts survives route changes.
//
// Activation policy (SHARED-CANVAS-ARCHITECTURE.md §5):
//   1. The current route declares a scene (route `handle.scene`) AND that scene is registered.
//      Phase 02.3 registers no production scene, so the normal site stays DOM-only and never
//      downloads the renderer.
//   2. The WebGL 2 API exists (no context is created for this check).
//   3. Then the renderer runtime chunk (three.js + React Three Fiber) is imported, and the one
//      shared <canvas> and renderer are created inside this element. They stay mounted for the
//      rest of the page load, also on routes without a scene (the canvas is then cleared and idle).
//   4. On any failure the renderer is unmounted and the site continues DOM-only.
export const SCENE_HOST_ID = "scene-host";

const registeredSceneCount = () => sceneRegistry.ids().length;

export function SceneHost() {
  const matches = useMatches();
  // Re-evaluate the route's scene when scenes are registered (development and diagnostics builds).
  useSyncExternalStore(sceneRegistry.subscribe, registeredSceneCount);
  const requestedScene = sceneForMatches(matches, sceneRegistry);
  const renderer = useSyncExternalStore(rendererController.subscribe, rendererController.getState);
  const [runtime, setRuntime] = useState<RendererRuntimeModule | null>(null);

  useEffect(() => {
    if (requestedScene !== null && renderer.status === "dormant") {
      rendererController.dispatch({ type: "activate", webgl2Api: hasWebGL2Api() });
    }
  }, [requestedScene, renderer.status]);

  useEffect(() => {
    if (renderer.status !== "loading") return;
    let current = true;
    loadRendererRuntime().then(
      (module) => {
        if (current) setRuntime(module);
        rendererController.dispatch({ type: "runtime-loaded" });
      },
      (error: unknown) => rendererController.dispatch({ type: "runtime-failed", error: String(error) }),
    );
    return () => {
      current = false;
    };
  }, [renderer.status]);

  useEffect(() => {
    if (!(import.meta.env.DEV || import.meta.env.MODE === "diagnostics")) return;
    const target = window as unknown as Record<string, unknown>;
    target.__ZERO_TO_RENDERER_CONTROLLER__ = {
      getState: rendererController.getState,
      history: () => rendererController.history.slice(),
      retry: () => rendererController.dispatch({ type: "retry" }),
      shutdown: () => rendererController.dispatch({ type: "shutdown" }),
    };
  }, []);

  const Runtime = runtime?.RendererRuntime;
  return (
    <div
      id={SCENE_HOST_ID}
      className="layer layer--scene"
      data-layer="scene"
      data-renderer-status={renderer.status}
      data-scene-visual={sceneVisualOf(renderer)}
      aria-hidden="true"
    >
      {Runtime && isRendererMounted(renderer) ? (
        // A retry gets a new key, so it creates a new canvas element and a new renderer.
        <Runtime key={renderer.initAttempts} requestedScene={requestedScene} controller={rendererController} />
      ) : null}
    </div>
  );
}
