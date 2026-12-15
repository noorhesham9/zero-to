# Phase 02.6 — WebGL Context Restoration Warning (Gate D)

**Result: the warning was a real ownership defect. Corrected; PASS.** This replaces the Phase 02.5 classification ("console warning only"), which was wrong. That report is preserved unchanged.

## 1. Cause

`INVALID_OPERATION: delete: object does not belong to this context`

1. three.js adds a `dispose` listener to each geometry, texture and material for every renderer context that uploads it.
2. The Asset Manager keeps cached assets across a context loss.
3. After the restoration, the same objects upload again and gain a **second** listener.
4. When an asset was finally disposed, the old listener deleted objects of the dead context.

## 2. Correction

`AssetManager.contextLost()` calls `releaseGpuSide()`, which dispatches `dispose()` on tracked GPU resources **while the context is lost**. WebGL deletions are then no-ops, and three.js removes its stale listeners. CPU data, leases and the ledger do not change, and nothing is downloaded again. No warning is filtered or suppressed.

## 3. Evidence (WebGL calls traced, 3 losses, 4 scenes)

| | Before | After |
|---|---|---|
| Stale deletions | 33 (24 buffers, 6 textures, 3 vertex arrays) | 0 |
| Origin | all from `diagnostic/assets` | — |
| Canvas / renderer / context identity | 1 / 1 / 1 | 1 / 1 / 1 |

The browser regression test (`quality-hardening.spec.js`, "Gate D") fails without the correction and passes with it. A unit test covers the ownership rules.

## 4. Restoration limit

The renderer waits 5 s for the browser to restore the context; after that it stays in the readable DOM presentation for that page load. This policy was confirmed in this phase: 96 of 96 restorations inside the limit succeeded (CPU slowdown up to 8×, four browsers in parallel), and restorations after 5.6 s stayed DOM-only as designed.
