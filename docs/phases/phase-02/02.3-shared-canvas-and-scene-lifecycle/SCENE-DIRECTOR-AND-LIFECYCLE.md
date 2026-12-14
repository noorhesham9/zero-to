# Phase 02.3 — Scene Director and Lifecycle

Source: `client/src/experience/scenes/SceneDirector.ts` (pure TypeScript, no three.js or React). Tests: `tests/unit/scene-director.test.ts` (17 tests), browser `tests/e2e/rendering/lifecycle.spec.js`.

## 1. State model

| Status | Meaning |
|---|---|
| `idle` | no scene active, nothing pending (DOM-only route or initial) |
| `loading` | the scene module of the pending request is being imported |
| `preparing` | `prepare()` of the pending request is running |
| `entering` | `enter()` is running (synchronous) |
| `active` | exactly one scene active (a newer request may be pending: status shows the pending phase) |
| `failed` | the latest request failed; no active scene; not retried automatically |
| `suspended` | WebGL context lost; nothing is prepared; the latest request is remembered |
| `shutdown` | final; further requests are ignored |

Snapshot (immutable, `useSyncExternalStore`-compatible): `status, requestedId, pendingId, activeId, activeToken, failedId, error, generation`.

## 2. Transitions

```
                request(id)                    load ok              prepare ok          enter ok
  idle/active/failed ──────────▶ loading ───────────────▶ preparing ───────────▶ entering ─────────▶ active
        ▲                          │ superseded / suspend / shutdown: cancel → late result discarded + disposed
        │ request(null)            │ load or prepare rejects ─────────▶ failed (previous scene retired)
        │                          │                                        enter throws ─▶ failed
        └──── active ── request(null) ── exit("cleared") + dispose ──▶ idle
  any ── suspend() ──▶ suspended ── resume() ──▶ idle → loading (latest requested id only)
  any ── shutdown() ──▶ shutdown (final)
```

## 3. Preparation, activation, updates

- `start(id)`: a new generation token, an `AbortController` and a `ResourceScope` labelled `scene:<id>#<token>`; status `loading`.
- After `load()` and after `prepare()`, the director checks that the request is still the current one (`pending === this request` and not suspended/shut down). If not, the result is discarded and disposed.
- `enter()` runs before the commit. At the commit the previous scene is retired (exit + disposal), the new one becomes active, `onActivate` applies its camera and frame mode, and one frame is requested.
- Updates: the R3F stage has one `useFrame` subscriber which calls `active.prepared.update()`; no React state is set per frame.

## 4. Replacement policy (chosen and why)

The previous scene **stays visible while the next one loads and prepares**, and is retired only at the commit, so a successful replacement never shows an empty frame (verified: during a gated preparation of C the framebuffer still shows A's orange). If the next scene fails, the previous one is retired too, because it no longer matches the current route; the canvas is then empty and the DOM is complete. Returning to the still-active scene while another is pending cancels the pending one without re-entering. No crossfades, wipes or other cinematic transitions exist.

## 5. Exit and disposal

`retire()` calls `exit(reason)` once, then queues the entry for disposal. While a view is attached (the R3F stage), disposal waits for `viewCommitted()`, which the stage calls in a layout effect after React has removed the retired scene from the scene graph: three.js would otherwise re-upload a disposed geometry still referenced by a mounted mesh on the next frame. Without an attached view (tests, shutdown, context loss) disposal is immediate. Disposal = `PreparedScene.dispose?.()` + `ResourceScope.dispose()`; both idempotent.

## 6. Cancellation

See SCENE-CANCELLATION-AND-CONCURRENCY.md. Reasons: `superseded`, `cleared`, `suspended`, `shutdown`.

## 7. Error handling

- Unknown scene id → `failed` with `UnknownSceneError` (no throw).
- `load()`/`prepare()` rejects → scope disposed, previous retired (`exit("failed")`), `failed`.
- `enter()` throws → scope disposed, previous retired, `failed`; the scene never becomes active.
- Same id requested again after failure → de-duplicated (no automatic retry loop); `retryFailed()` retries explicitly.
- Errors in hooks (`onActivate`, `onDeactivate`, `exit`, `dispose`) and in the event listener are caught; they never break the lifecycle (unit test).

## 8. Integration points for later phases (not implemented)

- **Transitions (Phase 05):** a transition would run between `prepare()` resolving and the commit, with the outgoing scene still active; it must observe the same generation token and be cancellable by a newer request.
- **Motion Engine (02.4):** consumes `active` scene + `frameMode`; must never create a second frame loop (see CAMERA-AND-RENDER-SCHEDULING.md).
- **Adjacent-scene preparation (Asset Manager, 02.5):** the director allows only one pending request today; preparing neighbours needs an explicit memory budget first.

## 9. Evidence

Unit: idle start; load → prepare → enter → active; previous scene kept during preparation then replaced and disposed; de-duplication; A → B → C with slow B; slow preparation cancelled and late result disposed; failed preparation (and explicit retry); failed activation; unknown id; null route; return to the active scene; back to an earlier scene; shutdown during preparation; context loss during preparation with resume of the latest request; deferred disposal until the view commits; a 60-request interleaved stress (max 1 active scene, exactly 1 live resource at the end, nothing disposed twice); hook errors contained. Browser: the same scenarios through the real router and shell (lifecycle, recovery and resources specs).
