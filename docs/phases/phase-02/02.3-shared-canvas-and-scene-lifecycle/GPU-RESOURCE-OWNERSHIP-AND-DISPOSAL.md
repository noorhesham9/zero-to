# Phase 02.3 — GPU Resource Ownership and Disposal

Source: `experience/resources/ResourceScope.ts`. Tests: `tests/unit/resource-ownership.test.ts` (9), browser `rendering/resources.spec.js`, `lifecycle.spec.js`, `recovery.spec.js`.

## 1. Ownership rules

| Category | Owner / who disposes | Rule |
|---|---|---|
| renderer-owned (WebGLRenderer, its caches, programs, default camera and scene) | `RuntimeSession`; React Three Fiber disposes at final shutdown | never disposed by scene replacement |
| scene-owned (geometry, material, texture, render target, objects, listeners, timers, subscriptions) | the request's `ResourceScope`, disposed by the Scene Director exactly once | allocate with `resources.own(x, kind)` or `resources.onDispose(fn, kind)` |
| shared | `SharedResourceRegistry.acquire(key, create, kind)` → lease held by the scope | disposed only when the last lease is released |
| pending preparation | the pending request's scope | closed (disposed) at cancellation; later registrations are disposed immediately |
| declarative (JSX `<sphereGeometry />`, lights) | React Three Fiber, on unmount | never registered in a scope (no double disposal) |
| external (objects a scene did not create) | their owner | never disposed by the scope |

Scope disposal runs in reverse registration order, collects errors (`disposalErrors`) without stopping, and is idempotent (`repeatedDisposals` counts ignored repeats). A `ResourceLedger` counts created/disposed per kind for diagnostics.

## 2. React Three Fiber disposal behaviour (verified in the installed 8.18.0 source)

- On unmount R3F disposes **declaratively created children** (objects in `__r3f.objects` and child objects) with a `dispose()` method, asynchronously at idle priority (`unstable_IdlePriority`), unless `dispose={null}` or the object is a `<primitive>`.
- Objects passed **as props** (`<mesh geometry={g} material={m}>`) are not R3F instances and are not disposed by R3F.
- At root unmount R3F calls `renderLists.dispose()`, `forceContextLoss()` and disposes the store's members (including the renderer) after a 500 ms delay.

Therefore: scope-owned objects are passed as props and the meshes use `dispose={null}` as an explicit marker; scene B's lime sphere is declarative and left to R3F, which proves both paths coexist without double disposal. Because R3F's declarative disposal is asynchronous, the stress test waits until the renderer's geometry count has settled before measuring.

## 3. Shared-resource rules

Scenes A and B lease one ring geometry and one ring material. Replacing A by B keeps them (references 2 → 1 at A's disposal); a route without a scene releases the last lease and disposes them (shared 0). A repeated lease release is ignored. A lease taken by a cancelled (closed) scope is released at once.

## 4. Disposal order with the view

The director disposes a retired scene only after the R3F stage has committed a render without it (`viewCommitted()`), because three.js would otherwise re-upload a disposed geometry still referenced by a mounted mesh. During context loss and shutdown disposal is immediate.

## 5. Stress test (actual, headless Chromium 160, SwiftShader, 1280×720)

Sequence: warm-up 2 cycles (A → B → C), reference at A, **24 measured replacements** (8 × B → C → A), **10 cancelled preparations** of C (after allocation), a route without a scene, final shutdown.

| Stage | Owned live | Shared | renderer.info geometries | textures | programs | draw calls |
|---|---|---|---|---|---|---|
| reference: A after warm-up | 4 | 2 | 2 | 0 | 2 | 2 |
| after 3 … 24 replacements (each return to A, 8 rows) | 4 | 2 | 2 | 0 | 2 | 2 |
| after 10 cancelled preparations (A) | 4 | 2 | 2 | 0 | 2 | 2 |
| route without scene | 0 | 0 | 0 | 0 | 0 | 0 |
| final shutdown | 0 | 0 | — (context released) | — | — | — |

Ledger totals at the end (created = disposed): geometry 62/62, material 62/62, texture 30/30, timer 20/20, listener 20/20; `disposalErrors` 0, `lateRegistrations` 0. Raw data: `evidence/gpu-resource-stress.json`.

Interpretation: no monotonic growth of owned resources, GPU geometries, textures or shader programs within the tested scope; programs are released when their materials are disposed (2 → 0 at the empty route); every resource explicitly created by the diagnostic fixtures recorded a disposal.

## 6. Warm caches and limits

- `renderer.info.programs` and three.js's internal caches may legitimately persist while materials of the same kind exist; the test compares counts at equivalent points after a warm-up rather than expecting zero mid-session.
- `renderer.info` counts objects, **not bytes**; it does not prove total GPU memory use. Browser GPU process memory was not measured (no reliable API in headless Chromium).
- SwiftShader is a CPU implementation; driver-level leaks on real GPUs are NOT VERIFIED.
- Long sessions (hours), many distinct scenes and real textures (KTX2, large images) are future Asset Manager (02.5) scope.
