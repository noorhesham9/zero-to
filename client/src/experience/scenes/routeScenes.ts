// Route → scene selection (Phase 02.3).
//
// Scenes are declared on routes through React Router's `handle` (RouteSceneHandle), so the
// centralized route registry stays the only route definition. The deepest matching route that
// declares a scene wins. A route without a declaration, an unknown route, or a declared id that
// is not registered resolves to null: DOM-only, no renderer is requested.
//
// Homepage section → scene selection is a future source of requests (Phase 02.4 / 05); the
// Scene Director accepts requests from any source.

import type { RouteSceneHandle, SceneId } from "./contracts";
import type { SceneRegistry } from "./SceneRegistry";

export interface RouteMatchLike {
  params: Readonly<Record<string, string | undefined>>;
  handle?: unknown;
}

const isSceneHandle = (handle: unknown): handle is RouteSceneHandle =>
  typeof handle === "object" && handle !== null && "scene" in handle;

export function sceneForMatches(matches: readonly RouteMatchLike[], registry: SceneRegistry): SceneId | null {
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index];
    if (!isSceneHandle(match.handle) || match.handle.scene === undefined) continue;
    const declared = match.handle.scene;
    const id = typeof declared === "function" ? declared(match.params) : declared;
    return id !== null && registry.has(id) ? id : null;
  }
  return null;
}
