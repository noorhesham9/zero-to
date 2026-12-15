# Phase 02.5 — Asset Manager Architecture

Status words: **Implemented** (in code), **Tested** (automated test with the result recorded), **Not verified**, **Deferred**, **Proposed**.

## 1. Modules (implemented)

```text
client/src/experience/
  assets/
    contracts.ts          type-only discriminated definitions (model / texture / environment / image)
    AssetRegistry.ts      validation, id / variant / dependency / fallback resolution (pure TS)
    AssetQueue.ts         priority queue P00–P04, bounded concurrency (4), aging, pause/resume (pure TS)
    fetchWithProgress.ts  streamed fetch with real byte progress and abort (pure TS)
    AssetManager.ts       entries, leases, dedup, cancellation, late results, LRU cache, GPU generation (pure TS)
    progress.ts           group progress (determinate / indeterminate, never fabricated) (pure TS)
    VariantSlot.ts        quality-driven variant swap with atomic commit (pure TS)
    values.ts             loaded value types and instance helpers
    assetRuntime.ts       the application registry and manager (lazy: renderer runtime and labs only)
    loaders/              LAZY chunks, the only modules importing three.js loaders
      modelLoader.ts        GLTFLoader (GLB / glTF with external files) + poster variant
      textureLoader.ts      KTX2Loader (renderer-bound worker pool) + ordinary images
      environmentLoader.ts  RGBELoader + PMREMGenerator (renderer-bound)
      imageLoader.ts        fetch → ImageBitmap
      textureSupport.ts     colour space per texture role, format names, size estimates
  quality/                Adaptive Quality Engine (see ADAPTIVE-QUALITY-ENGINE-ARCHITECTURE.md)
  resources/ResourceScope.ts   EXTENDED: new kind "asset-lease"; asset GPU objects use the same ledger
  scenes/contracts.ts, SceneDirector.ts   EXTENDED: scene preparation receives `assets` (acquire through the scene's scope)
  rendering/RendererRuntime.tsx           EXTENDED: GPU access for the manager, quality application (setDpr), sampler feed
```

The manager, registry, queue, progress and variant slot contain no three.js import, so they run under Vitest in Node with fake loaders (`tests/unit/asset-manager.test.ts`, `asset-registry-and-queue.test.ts`). Only the four loader modules import three.js loaders, and they are separate lazy chunks.

## 2. Responsibilities and boundaries

| Concern | Owner | Not owned by |
|---|---|---|
| Asset definitions and validation | AssetRegistry | scenes |
| Order and concurrency of transfers | AssetQueue | loaders |
| Transfer, decode, GPU preparation | family loader (lazy) | manager core |
| Sharing, leases, cancellation, cache, eviction | AssetManager | scenes, loaders |
| Which variant a scene shows | VariantSlot (per scene object) | manager |
| GPU object disposal accounting | existing ResourceLedger | a second disposal system (none added) |
| When a scene's leases end | the scene's ResourceScope, disposed by the Scene Director | scenes calling release by hand |
| Tier, render scale | QualityController | scenes |
| Applying the render scale | RendererRuntime (`state.setDpr`) | the controller (pure) |

No second Scene Director, renderer, frame loop or disposal system was added.

## 3. Scene Director integration (implemented, tested)

`SceneDefinition.prepare(context)` receives `context.assets.acquire(id, options)`. A lease taken there is registered in the scene's ResourceScope as kind `asset-lease`. The Scene Director already disposes that scope on exit, cancellation, failed preparation, late result and context loss (Phase 02.3), so every asset lease follows the same lifecycle without scene code. A cancelled preparation therefore releases its leases; a shared entry survives if another consumer still holds it.

Required assets are awaited in `prepare`, so a scene becomes `prepared` only when its required assets are **ready** (decoded and uploaded where the loader does so). Optional assets (the studio HDR) are acquired after activation and never block readiness.

## 4. Lifecycle of one request

```text
registry.resolveVariant(id, tier) ─► key id@version#variant
acquire ─► existing entry? share it (refs+1)  : new entry ─► queue (priority, aging)
queue slot ─► stage "fetching" (bytes, progress) ─► "decoding" (worker / parse, not interruptible)
          ─► "preparing" (GPU upload / PMREM) ─► "ready" (handle.ready resolves)
release ─► refs−1 ─► 0 refs: queued/fetching → abort ; decoding/preparing → orphan (late result disposed)
                     ready + "retain" → LRU cache ; ready + "release" → dispose
evict  ─► only entries with 0 refs ; ledger counts the disposed GPU objects
```

## 5. Rejected alternatives

- **drei `useGLTF` / `useLoader` caches**: global, unbounded, no reference counting or cancellation; they would be a second, uncontrolled cache.
- **`THREE.Cache` / `LoadingManager`**: no per-consumer ownership, no abort, progress only by item count.
- **Service Worker / IndexedDB persistence**: out of scope (prompt) and a privacy and invalidation surface; HTTP caching remains the browser's.
- **One three.js loader per request for KTX2**: would create a worker pool per texture; the pool is a renderer-bound service instead.
