# Phase 02.3 — Scene Cancellation and Concurrency

## 1. Mechanisms

| Mechanism | Where | What it guarantees |
|---|---|---|
| Monotonic generation token per request | `SceneDirector.start()` | a request can only commit while it is `this.pending` |
| Currency check after every `await` (`load`, `prepare`) | `SceneDirector.run()` | a superseded result is never activated |
| `AbortController` per request | `ScenePreparationContext.signal` | cooperative cancellation of work that supports it (timers, fetches, the abortable wait in Scene C) |
| Scope closed on cancellation | `cancelPending()` → `ResourceScope.dispose()` | everything the cancelled request allocated is released **immediately**; anything it allocates later is disposed on registration (`lateRegistrations`) |
| Late-result disposal | `discard()` | a `PreparedScene` that resolves after cancellation is disposed and logged (`discard-late`) |
| Single pending request | director | at most one preparation in flight; at most one active scene |
| Serialized commit | director | exit and disposal of the previous scene happen in the same synchronous commit as the activation |

**Limits stated honestly:** `AbortController` does not cancel a module `import()` or any work that ignores the signal. A superseded import is left to finish; its result is ignored (and its preparation never starts). A `prepare()` that ignores the signal runs to completion; its resources are already released (scope closed) and its result is disposed.

## 2. Latest-request-wins guarantee

A request commits only if `pending === request` at the moment it settles. Every new request (other than a duplicate of the pending or active id) replaces `pending`, aborts the old signal and closes the old scope. Therefore no stale request can activate, and at most one scene is active (unit stress test: `maxActive = 1` over 60 interleaved requests with gated preparations).

## 3. Required scenarios (all verified)

| # | Scenario | Expected | Actual | Evidence |
|---|---|---|---|---|
| 1 | A prepares and activates | A active | A active, orange pixel | unit "loads, prepares…"; browser "the shared canvas actually draws…" |
| 2 | A replaced by B | B active, A exited + disposed | A `exit("replaced")`, A resources disposed after the view commit | unit "keeps the previous scene…"; browser persistence table |
| 3 | A → B → C rapidly | C active | C active; activations `[A, C]` when B was gated | browser "rapid navigation" (`cancellation-rapid-navigation.json`) |
| 4 | B slow, resolves after C | B discarded | `discard-late` for B; never active | unit "latest request wins…"; browser "rapid navigation" |
| 5 | preparation rejects | failed, no leak | `failed`, owned live 0, shell usable | unit + browser "failed preparation and failed activation" |
| 6 | activation fails | failed, no leak | `failed`, owned live 0 | unit + browser (same test) |
| 7 | navigation while the renderer initializes | only the latest scene | runtime chunk held by the test, two navigations, release: the director received **only** `replacement` (geometry never requested, never loaded) | browser "navigation while the renderer runtime is still downloading" |
| 8 | same scene requested repeatedly | no reload | 5 extra requests → 5 `dedupe` events, `loadCount` unchanged, generation still 1 | unit + browser "repeated requests" |
| 9 | back to an earlier scene | prepared afresh | activations `[A, B, A]`, first A's resources disposed | unit "navigating back…"; browser persistence table |
| 10 | route with no scene | idle, resources released | `idle`, owned 0, shared 0, GPU geometries 0 | unit "a route without a scene"; browser resources stress |
| 11 | unmount while preparation pending | everything released | renderer shut down during a gated preparation: canvas removed, context lost, owned 0, shared 0, late result `discard-late` | unit "shutdown during preparation"; browser "final shutdown while a preparation is pending" |
| 12 | context loss while preparing | cancelled, redone after restore | suspended, owned 0; after restore the latest request is prepared again; first result discarded | unit "context loss during preparation…"; browser recovery spec |

Additional: a cancelled preparation of C that had allocated geometry, texture, material, a timer and a window listener: owned live dropped from 9 to 7 (B only) at the moment of cancellation, `timer` and `listener` live 0, `lateRegistrations` 0 after the late result settled (browser "a cancelled preparation releases what it allocated").

## 4. Determinism

No sleeps prove ordering. Browser tests use fixture gates (`gate("load"|"prepare", id)`, `release`, `reached`) and a held network route for the runtime chunk; waits are `expect.poll` on the director's observable state and event log. Unit tests use deferred promises and only drain already-settled promise chains. Stability: the 33 renderer browser tests passed 3 × in a row (99/99, 0 flaky).

## 5. Known limitations

- Only one pending request: adjacent-scene preloading is future work with an explicit memory budget.
- `enter()` is synchronous by contract; async activation work must be done in `prepare()`.
- Cancellation of network/asset loads inside scenes depends on those loaders honouring the signal (future Asset Manager).
