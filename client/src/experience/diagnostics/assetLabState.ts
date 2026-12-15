// Asset and quality lab state (Phase 02.5, diagnostics only). Plain stores, no React state per frame.

export interface Store<T> {
  get(): T;
  set(value: T): void;
  subscribe(listener: () => void): () => void;
}

export function createStore<T>(initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next) {
      if (Object.is(next, value)) return;
      value = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Which environment the asset scenes request ("off" = lights only). */
export const labEnvironment = createStore<"studio" | "invalid" | "off">("studio");
/** Synthetic GPU load (fragment-shader iterations per pixel) used to provoke real slow frames. */
export const labGpuLoad = createStore(0);

/** What the active diagnostic asset scene is actually showing (read by browser tests). */
export interface AssetSceneInfo {
  scene: string;
  markerVariant: string | null;
  markerKind: "model" | "poster" | null;
  markerTriangles: number | null;
  patternAsset: string | null;
  patternFormat: string | null;
  environment: "none" | "loading" | "applied" | "disabled-by-quality" | "deferred-save-data" | "failed";
  environmentGeneration: number | null;
  instances: number;
  commits: number;
}
export const assetSceneInfo = createStore<AssetSceneInfo | null>(null);
/**
 * Publishes what a scene shows from `enter` until `exit` of that same scene INSTANCE. Publishing during
 * prepare() would let a cancelled preparation that settles late overwrite the scene on screen, and
 * clearing by scene id would let an older instance erase a newer one (Phase 02.6).
 */
export function sceneInfoPublisher(initial: AssetSceneInfo) {
  let owner = false;
  return {
    enter: () => {
      releaseInfo?.();
      owner = true;
      releaseInfo = () => (owner = false);
      assetSceneInfo.set(initial);
    },
    exit: () => {
      if (!owner) return;
      owner = false;
      releaseInfo = null;
      assetSceneInfo.set(null);
    },
  };
}
let releaseInfo: (() => void) | null = null;
export const updateSceneInfo = (patch: Partial<AssetSceneInfo>) => {
  const current = assetSceneInfo.get();
  if (current) assetSceneInfo.set({ ...current, ...patch });
};

/** Variant slots of the active diagnostic scenes, for the stress tests (diagnostics only). */
export const labVariantSlots = new Map<string, { stats: Record<string, unknown>; leaseCount(): number }>();
/** Registers a scene's slot; the returned cleanup removes only this slot, never a newer instance's. */
export function registerLabSlot(id: string, slot: { stats: Record<string, unknown>; leaseCount(): number }): () => void {
  labVariantSlots.set(id, slot);
  return () => {
    if (labVariantSlots.get(id) === slot) labVariantSlots.delete(id);
  };
}
