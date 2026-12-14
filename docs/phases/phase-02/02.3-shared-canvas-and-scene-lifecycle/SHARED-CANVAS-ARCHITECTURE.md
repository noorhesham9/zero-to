# Phase 02.3 — Shared Canvas Architecture

## 1. Directory structure (new in `client/src`)

```
app/shell/SceneHost.tsx                 shell-owned scene layer: activation policy, lazy runtime mount (initial bundle)
experience/
  scenes/contracts.ts                   typed scene contract (type-only)
  scenes/SceneRegistry.ts               stable ids → lazy definitions (initial bundle, empty in production)
  scenes/routeScenes.ts                 route handle → scene id (initial bundle)
  scenes/SceneDirector.ts               lifecycle, cancellation, disposal ordering (lazy chunk)
  rendering/rendererState.ts            renderer availability state machine + bounded policy (initial bundle)
  rendering/capability.ts               WebGL 2 API presence check, no context (initial bundle)
  rendering/runtimeLoader.ts            the only import() of the runtime (initial bundle)
  rendering/RendererRuntime.tsx         the shared canvas, R3F root, WebGLRenderer, context loss (LAZY CHUNK)
  rendering/rendererConfig.ts           conservative renderer defaults (lazy chunk)
  camera/cameraFoundation.ts            default camera, scene camera application, aspect (lazy chunk)
  resources/ResourceScope.ts            ownership, shared leases, ledger (lazy chunk)
  diagnostics/renderDiagnostics.ts      counters, event log, diagnostics API types (lazy chunk)
  diagnostics/diagnosticScenes.ts       DIAGNOSTICS-ONLY: registration + fixture gates
  diagnostics/scenes/*.tsx              DIAGNOSTICS-ONLY: Scenes A, B, C (one chunk each)
features/render-lab/                    DIAGNOSTICS-ONLY: render lab route and page
```

Dependency direction: `app/shell → experience/{scenes,rendering}` (initial modules only) → lazy `RendererRuntime` → `camera`, `resources`, `scenes/SceneDirector`, `diagnostics/renderDiagnostics`. Diagnostic scenes import `scenes/contracts`, `resources` and `three`; nothing in `experience/` imports `features/` or `app/` (no cycles). No empty "future engine" modules were created.

## 2. Ownership

| Object | Owner | Lifetime |
|---|---|---|
| `#scene-host` element | `SceneHost` in the persistent `AppShell` layout route | page load |
| `<canvas class="scene-canvas">` | `RendererRuntime`, mounted once inside `#scene-host` | from the first scene request until page unload, failure or deliberate shutdown |
| React Three Fiber root (`createRoot(canvas)`) | `RuntimeSession` (one per canvas element) | same as the canvas |
| `WebGLRenderer` (one WebGL 2 context) | created by the session's `gl` factory inside `root.configure()` | same as the canvas |
| shared `PerspectiveCamera` | the session (camera foundation) | same as the canvas |
| `SceneDirector` | the session | same as the canvas |
| scene resources | the scene request's `ResourceScope` (see GPU report) | one activation |

Exactly one canvas, one renderer and one primary context exist while the renderer is mounted. Route changes only change the `requestedScene` prop of `RendererRuntime`.

## 3. Integration with the application shell

`SceneHost` reads the current route matches (`useMatches()`), resolves the declared scene (`sceneForMatches`) and keeps the runtime mounted as a child of `#scene-host`. Because `SceneHost` lives in the layout route, the runtime is never unmounted by navigation. Nothing in a route component owns or creates a canvas. The host keeps `aria-hidden="true"` and `pointer-events: none`; it exposes `data-renderer-status` (dormant, unsupported, loading, initializing, ready, context-lost, failed, shutdown) for tests and future UI.

## 4. Lazy boundary

`runtimeLoader.ts` holds the only `import("./RendererRuntime")`. The production build emits it as one chunk `RendererRuntime-*.js`: 609.56 kB raw / **162.41 kB gzip-9** (three.js 0.173.0, @react-three/fiber 8.18.0, react-reconciler, the runtime, director, camera, resources). The diagnostics build splits it into `RendererRuntime-*.js` (45.41 kB gzip-9) and `three.module-*.js` (118.09 kB) because the scene chunks also import three. A failed import is not cached, so an explicit retry can request it again.

## 5. Initialization (activation) policy

1. The current route declares a scene in its React Router `handle` **and** the id is registered. In Phase 02.3 **no production scene is registered**, so the public site never requests the runtime (verified in the production build: one script request per route, `data-renderer-status="dormant"`).
2. The WebGL 2 API exists (`typeof WebGL2RenderingContext === "function"`); no context is created for this check. Otherwise: `unsupported`, nothing downloaded.
3. The runtime chunk is imported (`loading`), then mounted (`initializing`); the real renderer construction is the capability test. Success → `ready`; failure → `failed` (DOM-only).
4. The renderer stays mounted after its first activation, also on routes without a scene (the director clears the scene; the canvas is transparent and idle).

The ordinary semantic application renders immediately: no loader, no blocking, and no renderer download on public routes.

## 6. Renderer defaults (three 0.173 / R3F 8.18)

| Setting | Value | Reason |
|---|---|---|
| WebGL version | 2 (three r163+ supports WebGL 2 only) | verified in three source: "WebGL 1 is not supported since r163" |
| `antialias` | true | cheap for the diagnostic geometry; the Quality Engine (02.5) may switch per tier |
| `alpha`, `premultipliedAlpha` | true, true | transparent clear so DOM layers and page backgrounds composite normally |
| `depth` / `stencil` | true / false | no stencil until a technique needs it |
| `powerPreference` | `"default"` | do not force the discrete GPU for diagnostic content |
| `preserveDrawingBuffer` | false | no extra copies |
| `failIfMajorPerformanceCaveat` | false | software rendering accepted for now (Quality Engine decision) |
| DPR | `[1, 2]` (capped at 2; verified 2 on Pixel 7 emulation, DPR 2.625) | |
| colour | `flat: true` (NoToneMapping), `linear: false` (sRGB output) | palette colours render as authored |
| shadows, post-processing, reflections | none | out of scope |
| frame loop | `demand` by default (see CAMERA-AND-RENDER-SCHEDULING.md) | |
| pointer events | no R3F event system is connected | the canvas never intercepts input |

## 7. Persistence (verified in the browser)

`renderer-persistence.json` / lifecycle test "scene replacement keeps the same canvas, renderer and WebGL context": across geometry → replacement → controlled → geometry → `/work` (real route, no scene) → Back → Forward, the canvas element carries the same JS marker, `canvas.getContext("webgl2")` returns the same marked context object, the serial ids stay canvas #1 / renderer #1 / context #1 and `rendererCreations = 1`, `canvasElementsCreated = 1`, one `<canvas>` in the document.

Legitimate recreation (not a leak): (a) initial creation failure, (b) DOM-only fallback after a context that was not restored, followed by an explicit retry (new canvas #2, renderer #2; the old one is released first), (c) deliberate shutdown, (d) page reload. Same-context restoration after a context loss keeps renderer #1 and context #1.

## 8. Shutdown

`RuntimeSession.dispose()`: clears the restore timer, shuts the director down (cancels pending work, disposes the active scene immediately), removes every listener and observer, then `unmountComponentAtNode(canvas, cb)`. React Three Fiber unmounts the tree and, after its internal 500 ms delay, disposes render lists, calls `forceContextLoss()` and disposes the renderer, then calls back (`renderer-released`). A retry is refused while `releasePending` is true, so an old context is always released before a replacement is created. Browser test "final shutdown while a preparation is pending" verifies: canvas removed, the old context reports `isContextLost() === true`, `renderer-released` recorded, owned and shared resources 0, the late preparation disposed.

## 9. StrictMode

StrictMode stays enabled (`main.tsx`). `RendererRuntime`'s setup is a layout effect keyed by the canvas element: the cleanup schedules teardown with `setTimeout(0)`, and StrictMode's immediate re-setup finds the session and cancels that teardown. Verified against the Vite development server (the only build where React double-invokes effects): exactly **1** renderer and **1** canvas after load and after two navigations (`strict-mode.spec.js`). Route changes during loading, unmount during asynchronous preparation and failed imports are covered in SCENE-CANCELLATION-AND-CONCURRENCY.md and WEBGL-CAPABILITY-AND-FALLBACK.md.
