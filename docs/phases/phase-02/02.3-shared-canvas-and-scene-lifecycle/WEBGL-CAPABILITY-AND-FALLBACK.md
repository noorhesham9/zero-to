# Phase 02.3 — WebGL Capability and Fallback

## 1. Capability requirements

three.js 0.173 supports **WebGL 2 only** (source: "WebGL 1 is not supported since r163"). React Three Fiber 8.18 creates the renderer synchronously in `root.configure()` through our `gl` factory.

## 2. Initialization behaviour

| Step | Check | Context created? |
|---|---|---|
| 1 | route declares a registered scene | no |
| 2 | `typeof WebGL2RenderingContext === "function"`; if not → `unsupported`, runtime **not downloaded** | no |
| 3 | runtime chunk import; failure → `failed` (`runtime-failed`) | no |
| 4 | `new WebGLRenderer(...)` (the real capability test) | the primary context, or none |

No separate probing context is ever created, so there is no second context to release. Note: when context creation fails, three.js itself calls `getContext()` twice within the one failed construction (with the requested attributes, then without, to word its error message). Observed: `webglContextRequests: 2` for one initialization attempt.

## 3. Failure handling

- Constructor failure: the half-created R3F root is released (`unmountComponentAtNode`), the controller goes to `failed` with the error (for example "Error creating WebGL context."), `SceneHost` unmounts the runtime, the canvas is removed.
- Import failure: `failed`; the loader does not cache the rejected promise.
- Unmount during initialization: the runtime session is created synchronously in a layout effect; StrictMode and unmount teardown are handled by the deferred teardown (SHARED-CANVAS-ARCHITECTURE.md §8–9).
- Retry policy: `maxInitAttempts = 2` (the first attempt plus one manual retry), only after the previous renderer was released (`releasePending` false). No automatic retry loop: navigation after a failure never re-attempts (verified: `initAttempts` stays 1, no further `getContext` calls).
- User-facing status: the host exposes `data-renderer-status`; the DOM is complete, so no blocking message is shown. The diagnostics lab shows the status and a "Retry renderer" button only while a retry is allowed. A designed public notice belongs to the art-direction and Quality Engine phases.

## 4. DOM-only fallback (actual browser evidence)

| Environment | Kind | Observed |
|---|---|---|
| `getContext("webgl2"/"webgl")` returns null (init script) | **injected** failure | `failed` "Error creating WebGL context.", 1 attempt, no canvas; work archive, all four project pages (client-side), homepage services and the contact form (name filled, Send enabled) all usable; a full load of `/` makes **0** WebGL requests (renderer not even activated) |
| `WebGL2RenderingContext` deleted (init script) | **injected** missing API | `unsupported`; the runtime chunk and three were **never requested** |
| runtime chunk request aborted (network route) | **injected** import failure | `failed`; no page error; site usable |
| Chromium launched with `--disable-webgl --disable-webgl2` | browser-level disable (not a script injection) | `WebGL2RenderingContext` still exists (`function`), so the runtime was downloaded once and initialization failed: "Error creating WebGL context.", 1 attempt, no canvas; homepage, archive, all four project pages and the contact form usable |
| production build, public routes | no scene requested | `dormant`; no runtime, no canvas, no context |

None of these is a naturally observed hardware failure; real blocklisted GPUs, old browsers and iOS Safari were not available (NOT VERIFIED).

Screenshot: `evidence/09-dom-only-fallback-lab.jpg` (injected failure: lab text, links and status, no canvas).

## 5. Unsupported-environment behaviour

The site is a complete DOM application without WebGL: navigation, the four campaigns, the six services, About/Philosophy, the showreel and the contact form never depend on the renderer. A browser with the API but no usable GPU downloads the 162.41 kB gzip runtime once before failing; avoiding that would need a probing context, which this phase deliberately avoids (decision for the Quality Engine, 02.5).
