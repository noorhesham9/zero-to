# Phase 02.5 — Asset Failure, Context Loss and Recovery

## 1. Asset failures (implemented, tested)

| Failure | Error code | Behaviour | Test |
|---|---|---|---|
| HTTP 4xx / 5xx | `http` | 5xx and 408 / 429 retried at most 2 more times with backoff; 4xx fails at once | unit "retries a retryable HTTP failure…" |
| Network error | `network` | retried (bounded) | unit |
| Missing glTF dependency | `dependency-missing` | fails before parsing, nothing partial created → registered fallback | browser "failures fall back safely" (the 404 of `missing-dependency.bin` is real) |
| Corrupt GLB | `decode` | → fallback `diag/marker` | browser |
| Corrupt KTX2 | `decode` | → fallback `diag/pattern-png` | browser |
| Invalid HDR | `decode` | optional: no fallback; scene shows no environment (`failed`); scene, renderer and DOM intact | browser |
| Unknown asset id | `unknown-asset` | rejected at acquire | unit |
| Fallback chain exhausted | last error | consumer's `ready` rejects; required assets fail the scene preparation, which the Scene Director contains (DOM stays) | unit + Phase 02.3 lifecycle tests |

Failed entries are never cached. Every failure is counted (`failures`, `fallbacksUsed`) and visible in the asset laboratory.

## 2. Context loss (implemented, tested)

On `webglcontextlost` (existing Phase 02.3 handling, preserved):
- the **asset queue pauses**: no new transfer or GPU preparation starts; requests made during the loss stay `queued`; a request released during the loss is cancelled without ever starting;
- the GPU access reports no renderer; loaders waiting for the GPU wait (abortable);
- the sampler resets and the quality controller's timers are interrupted (no change is decided from the loss);
- the composition becomes DOM-only with the readable Phase 02.4A fallback (opaque scene background, no masks).

On restoration:
- the GPU generation increases; GPU-only data (PMREM targets) is rebuilt from retained CPU data **without a new download**; CPU-backed textures and geometry are re-uploaded by three.js;
- the queue resumes and waiting requests complete;
- the active scene re-applies its environment; the composition returns to hybrid.

Retries remain bounded by the Phase 02.3 recovery policy (restoration timeout → permanent DOM-only).

Browser ("context loss: the queue pauses…", High tier with the environment applied):
- `queue.paused` true during the loss; the request made during the loss is `queued`, the one released during the loss counts as `cancelledQueued +1` and was never requested (`/project1.webp` never fetched);
- screencast during the loss: maximum white share **< 1 %** of the empty section area (no white-canvas regression of Phase 02.4A);
- readable fallback (contrast helper) — `evidence/24-context-loss-assets-fallback.jpg`;
- after restore: the queued request becomes ready, composition hybrid, environment `applied`, GPU generation +1 and the studio entry re-stamped with it, same canvas, same active scene — `evidence/25-context-restored-assets.jpg`, `context-loss-assets.json`.

Unit: "rebuilds GPU-only data after a context restoration without a new download".

## 3. Defect found and corrected during this phase: drawing on a context that is already lost

**Observed:** repeating the asset suites three times under parallel load, the context-loss test failed twice (2 of 3 repetitions): once with the uncaught page error `TypeError: Cannot read properties of null (reading 'trim')`, once with the renderer ending `failed`.

**Root cause (verified with stack traces):** `WEBGL_lose_context.loseContext()` (and a real GPU loss) makes the context lost **immediately**, but the browser dispatches `webglcontextlost` later as a task. A frame can run in between. If that frame needs a **new** shader program — here, right after the HDR environment was applied, which changes the material programs — three.js 0.173.0 compiles it and calls `gl.getProgramInfoLog(program).trim()`; on a lost context that returns `null` and throws inside the R3F frame loop. The stack ran `xp.render → renderBufferDirect → getUniforms → w` (three's program info-log check). The `failed` status of the other run was the 5 s restoration timeout expiring while the test took screenshots during the loss on the loaded machine.

**Correction:** the shared renderer's `render` is wrapped once at creation (`RendererRuntime.tsx`): when `gl.isContextLost()` is true the draw is skipped and counted (`renderCounters.lostContextDrawsSkipped`). Nothing can be drawn on a lost context anyway; the next frame after restoration draws normally. No second renderer or loop.

**Regression test:** integration.spec "a draw that needs a new shader program between the context loss and its event is skipped, not a crash" uses a diagnostics probe (`loseContextAndDrawNewProgram`) that loses the context and draws a material with a brand-new program **in the same task**. Verified to fail with the identical stack when the guard is disabled, and to pass with it. The context-loss tests were then repeated 5× under load with the Phase 02.3 recovery tests: 50 / 50 passed.

**Test-only change:** the asset context-loss test opens the lab with the diagnostics-only `?restoreTimeoutMs=30000` override (removed from the production build), because its readability screenshots during the loss can exceed 5 s on a loaded machine. The 5 s policy itself remains covered by the Phase 02.3 recovery tests.

## 4. WebGL unavailable / renderer failure

Unchanged Phase 02.3 behaviour, re-run in the full suite: with WebGL disabled the renderer fails once and the site stays complete (`rendering-webgl-disabled`); a failed runtime download leaves the site DOM-only. The asset runtime is part of the lazy renderer runtime, so it never loads when WebGL is unavailable. Not separately tested: an asset request issued from a laboratory while WebGL is disabled (the labs require the renderer).

## 5. Limitations

- A real GPU-driver context loss was not produced; losses were triggered with `WEBGL_lose_context` (SwiftShader and the hardware GPU).
- Possible single white frame between a real GPU loss and the browser event (Phase 02.4A limitation) still applies.
