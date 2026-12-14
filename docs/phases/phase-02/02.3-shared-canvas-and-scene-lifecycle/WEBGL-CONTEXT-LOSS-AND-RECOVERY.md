# Phase 02.3 — WebGL Context Loss and Recovery

## 1. Event handling (actual implementation)

Listeners on the one canvas (`RendererRuntime.tsx`), registered after three.js's own listeners:

- `webglcontextlost`: `preventDefault()` (three.js does too) so the browser may restore the context; `contextLostEvents++`; controller → `context-lost` (or `failed` when the loss limit is exceeded); director `suspend()` → pending preparation cancelled (signal aborted, scope released), active scene exited (`context-lost`) and its resources disposed immediately (GPU deletes are no-ops on a lost context; the JS objects are released and never reused); loop → `never`; a restore timer starts.
- `webglcontextrestored`: timer cleared; controller → `ready`; three.js has already re-initialized its GL state (`initGLContext()`, same renderer object); director `resume()` → prepares **only the latest requested scene** with fresh resources; loop mode restored; one frame requested.

The listeners are removed before final teardown, so React Three Fiber's own `forceContextLoss()` during shutdown is not treated as a failure.

## 2. Recovery strategy and limits (`RENDERER_POLICY`)

| Policy | Value | Effect |
|---|---|---|
| same-context restoration | preferred | the renderer, canvas and context object are kept |
| `restoreTimeoutMs` | 5,000 | no `webglcontextrestored` in time → `failed`, DOM-only, renderer released |
| `maxContextLosses` | 3 per page load | the 4th loss → `failed` immediately, no retry offered |
| `maxInitAttempts` | 2 | after a timeout fallback one manual retry creates a **new** canvas and renderer (after the old one was released) |

No infinite restart loop is possible: every path ends in `ready` or `failed`, and leaving `failed` needs an explicit retry within the attempt budget.

## 3. Tests (real context loss via `WEBGL_lose_context`, headless Chromium, SwiftShader)

| Test | Result |
|---|---|
| loss on scene A | `context-lost`, director `suspended`, `gl.isContextLost() === true`, loop `never`, owned resources 0, 1 loss event |
| DOM during loss | lab navigation to scene B works; B is remembered, **not loaded** (load count 0); status text "context-lost" |
| restoration | `ready`; **scene B** (latest request) active, not A; framebuffer violet; same canvas marker, same context-object marker; `rendererCreations` 1; activations `[A, B]`; 1 restored event |
| loss while C is preparing | preparation cancelled, owned 0; after restore C is prepared again; the first result `discard-late`; C active with its 5 resources |
| no restoration | after the 5 s timeout `failed` ("WebGL context was not restored"), canvas removed, page usable; "Retry renderer" enabled once the old renderer was released; retry → canvas #2, renderer #2, scene restored (orange); a second loss without restore → `failed`, no retry button (budget used) |
| 4 losses | 3 × loss/restore OK, the 4th → `failed` "WebGL context lost too often", no canvas, no retry; navigation does not re-initialize (`initAttempts` 1) |
| duplicate renderer after recovery | none: same-context restore keeps renderer #1; reconstruction after failure creates #2 only after #1 was released and removed |

Evidence: `context-loss-and-restore.json`, screenshots `10-context-lost-dom-usable.jpg`, `11-context-restored.jpg`.

## 4. Scene changes during failure

Requests during a loss update `requestedId` only; nothing is prepared until restoration. A route without a scene during the loss results in `idle` after restoration. After `failed`, requests are ignored by the unmounted renderer; the DOM handles navigation.

## 5. Verified and unverified

- **Verified:** real browser context loss and same-context restoration through `WEBGL_lose_context` in Chromium (software renderer); timeout fallback; loss limit; manual reconstruction.
- **Not verified:** a naturally occurring GPU reset or driver crash, hardware GPUs, mobile GPUs and background-tab eviction on iOS/Android, Safari and Firefox. Forced context loss is diagnostics-only and is never used in normal navigation.
