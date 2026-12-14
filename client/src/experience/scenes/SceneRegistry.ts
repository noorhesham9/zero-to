// Scene Registry (Phase 02.3).
//
// Maps stable scene ids to lazy scene definitions. It holds only ids, labels and loader
// functions, so it is safe in the initial bundle: no scene module, three.js or renderer code
// is loaded until the Scene Director calls definition.load().
//
// Phase 02.3 registers no production scene. Diagnostic scenes are registered only in
// development and in the dedicated diagnostics build (see features/render-lab).

import type { SceneDefinition, SceneId } from "./contracts";

export class DuplicateSceneError extends Error {
  constructor(readonly sceneId: SceneId) {
    super(`Scene "${sceneId}" is already registered`);
    this.name = "DuplicateSceneError";
  }
}

export class UnknownSceneError extends Error {
  constructor(readonly sceneId: SceneId) {
    super(`Scene "${sceneId}" is not registered`);
    this.name = "UnknownSceneError";
  }
}

const SCENE_ID_PATTERN = /^[a-z][a-z0-9]*(?:[-/][a-z0-9]+)*$/;

export class SceneRegistry {
  private readonly definitions = new Map<SceneId, SceneDefinition>();
  private readonly listeners = new Set<() => void>();

  /**
   * Register a scene. A second registration of the same id throws, unless it is the very same
   * definition object (idempotent re-registration, for example a module evaluated twice in
   * development hot reload).
   */
  register(definition: SceneDefinition): void {
    if (!SCENE_ID_PATTERN.test(definition.id)) throw new TypeError(`Invalid scene id "${definition.id}"`);
    const existing = this.definitions.get(definition.id);
    if (existing === definition) return;
    if (existing) throw new DuplicateSceneError(definition.id);
    // Definitions are immutable once registered; the same object is stored, so identity is stable.
    this.definitions.set(definition.id, Object.freeze(definition));
    for (const listener of this.listeners) listener();
  }

  has(id: SceneId): boolean {
    return this.definitions.has(id);
  }

  get(id: SceneId): SceneDefinition | undefined {
    return this.definitions.get(id);
  }

  /** Lookup that throws UnknownSceneError for a missing id. */
  require(id: SceneId): SceneDefinition {
    const definition = this.definitions.get(id);
    if (!definition) throw new UnknownSceneError(id);
    return definition;
  }

  ids(): SceneId[] {
    return [...this.definitions.keys()];
  }

  /** Bound, so it can be passed to useSyncExternalStore directly. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
}

/** The application's registry. Empty in production in Phase 02.3. */
export const sceneRegistry = new SceneRegistry();
