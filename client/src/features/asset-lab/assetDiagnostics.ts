// Asset and quality diagnostics API (Phase 02.5). Exposed as window.__ZERO_TO_ASSETS__ and
// window.__ZERO_TO_QUALITY__ for the browser tests. Diagnostics builds only.

import { assetManager, assetRegistry } from "../../experience/assets/assetRuntime";
import type { AcquireOptions, AssetHandle } from "../../experience/assets/AssetManager";
import { ProgressGroup } from "../../experience/assets/progress";
import { assetSceneInfo, labEnvironment, labGpuLoad, labVariantSlots } from "../../experience/diagnostics/assetLabState";
import { frameSampler, getPreferenceState, qualityController, qualitySignals, setQualityPreference } from "../../experience/quality/qualityRuntime";
import { isQualityPreference } from "../../experience/quality/preferences";
import { resourceLedger } from "../../experience/resources/ResourceScope";

export const ASSETS_GLOBAL = "__ZERO_TO_ASSETS__";
export const QUALITY_GLOBAL = "__ZERO_TO_QUALITY__";

const handles = new Map<number, AssetHandle>();
/** Synthetic sample clock: continuous across inject() calls so no artificial gap is created. */
let syntheticClock = 0;
let nextHandle = 1;

function describe(handle: AssetHandle) {
  return { id: handle.id, consumer: handle.consumer, released: handle.released, resolvedId: handle.resolvedId(), variant: handle.variantId(), progress: handle.progress(), facts: handle.facts() };
}

export function installAssetGlobals() {
  const target = window as unknown as Record<string, unknown>;
  target[ASSETS_GLOBAL] = {
    snapshot: () => ({ ...assetManager.snapshot(), ledger: resourceLedger.snapshot() }),
    registry: () => assetRegistry.list().map((definition) => ({ id: definition.id, family: definition.family, origin: definition.origin, variants: definition.variants.map((variant) => variant.id) })),
    acquire: (id: string, options: Partial<AcquireOptions> = {}) => {
      const handle = assetManager.acquire(id, { consumer: options.consumer ?? "lab:api", tier: options.tier ?? qualityController.getSnapshot().profile.assetTier, priority: options.priority, useFallback: options.useFallback, timeout: options.timeout });
      const key = nextHandle++;
      handles.set(key, handle);
      return key;
    },
    ready: async (key: number) => {
      const handle = handles.get(key);
      if (!handle) return { error: "unknown handle" };
      try {
        await handle.ready;
        return { ok: true, ...describe(handle) };
      } catch (error) {
        return { ok: false, error: (error as { code?: string }).code ?? String(error), message: String((error as Error).message ?? error), ...describe(handle) };
      }
    },
    describe: (key: number) => {
      const handle = handles.get(key);
      return handle ? describe(handle) : null;
    },
    release: (key: number) => {
      handles.get(key)?.release();
      handles.delete(key);
    },
    releaseAll: () => {
      for (const handle of handles.values()) handle.release();
      handles.clear();
    },
    progress: (keys: number[]) => {
      const group = new ProgressGroup();
      for (const key of keys) {
        const handle = handles.get(key);
        if (handle) group.add(handle);
      }
      return group.snapshot();
    },
    evictUnused: (id?: string) => assetManager.evictUnused(id),
    setTimeouts: (timeouts: { stallMs?: number; totalMs?: number }) => assetManager.setTimeouts(timeouts),
    setBudget: (budget: { maxEntries?: number; maxBytes?: number }) => assetManager.setBudget(budget),
    scene: () => assetSceneInfo.get(),
    slots: () => Object.fromEntries([...labVariantSlots].map(([id, slot]) => [id, { ...slot.stats, leaseCount: slot.leaseCount() }])),
    setEnvironment: (value: "studio" | "invalid" | "off") => labEnvironment.set(value),
    setGpuLoad: (iterations: number) => labGpuLoad.set(iterations),
  };
  target[QUALITY_GLOBAL] = {
    snapshot: () => ({ ...qualityController.getSnapshot(), listeners: qualityController.listenerCount, preferenceState: getPreferenceState(), signals: { ...qualitySignals }, sampler: { ...frameSampler.stats, lastWindow: frameSampler.lastWindow, cadenceMs: frameSampler.cadenceMs } }),
    setPreference: (value: string) => {
      if (!isQualityPreference(value)) throw new TypeError(`invalid preference ${value}`);
      setQualityPreference(value);
    },
    setSyntheticOnly: (value: boolean) => {
      frameSampler.syntheticOnly = value;
      frameSampler.reset(value ? "synthetic-start" : "synthetic-end");
    },
    /** SYNTHETIC samples (labelled as such in every window and change record). */
    inject: (intervalMs: number, count: number) => {
      let t = Math.max(syntheticClock, performance.now());
      for (let index = 0; index < count; index += 1) frameSampler.frame((t += intervalMs), true);
      syntheticClock = t;
      return frameSampler.lastWindow;
    },
    /**
     * SYNTHETIC samples every `intervalMs` from the last synthetic sample up to now, so the synthetic
     * stream covers real elapsed time without gaps however slowly the test drives it.
     */
    fill: (intervalMs: number) => {
      const now = performance.now();
      let t = syntheticClock > 0 && now - syntheticClock < 5000 ? syntheticClock : now - intervalMs;
      while (t + intervalMs <= now) frameSampler.frame((t += intervalMs), true);
      syntheticClock = t;
      return frameSampler.lastWindow;
    },
  };
}
