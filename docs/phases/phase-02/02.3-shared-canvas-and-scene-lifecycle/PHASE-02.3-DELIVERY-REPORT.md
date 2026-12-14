# Phase 02.3 — Shared Canvas & Scene Lifecycle: Delivery Report

Status: **delivered, awaiting owner acceptance.** Do not treat this phase as accepted until the owner records acceptance.

## 1. Executive summary

ZERO-TO V3 now has a real, reusable rendering foundation inside the persistent application shell. It consists of:

- one lazily loaded shared canvas in the shell-owned `#scene-host`, with one WebGL 2 renderer (three.js 0.173.0 through React Three Fiber 8.18.0);
- a typed scene contract, a Scene Registry and a Scene Director with a deterministic, cancellation-safe lifecycle;
- a minimal camera foundation, demand-first render scheduling, and GPU resource ownership with verified disposal;
- WebGL capability and failure handling, and real context-loss handling with bounded recovery.

All of it was verified with actual rendering in headless Chromium using SwiftShader, a software renderer. Across scene changes and real routes, the canvas, renderer and context keep the same identity. The latest request always wins and stale scenes never activate. Every cancellation path releases its resources. Context loss suspends rendering and restores the latest scene on the same context. When WebGL fails, the complete DOM application keeps working.

No production scene is registered yet. The public site therefore stays DOM-only and never downloads the 162.41 kB gzip runtime. Only the development server and a separate diagnostics build contain the three technical diagnostic scenes and the render lab.

## 2. Actual completed scope

| Area | Delivered |
|---|---|
| Pre-phase backup | Self-contained bundle (main + old-zeroto), manifests, the untracked owner file, state and a reference-pack checksum list. Integrity and an independent restoration were verified before any change. |
| 02.2 acceptance | `PHASE-02.2-OWNER-ACCEPTANCE.md` (103/1/0/6 = 110 recounted); roadmap updated |
| Shared canvas | `SceneHost` activation policy, lazy `RendererRuntime`, one canvas, renderer and camera per page load, StrictMode-safe session, final shutdown |
| Scene architecture | typed contract, registry with duplicate and unknown handling, route `handle` → scene selection, Scene Director (8 states) |
| Concurrency | generation tokens, `AbortSignal`, scopes closed on cancellation, late-result disposal, one pending and one active scene |
| Camera and scheduling | default camera, scene camera transfer, aspect updates; one R3F loop in `demand` / `always` / `never` |
| Layers | canvas behind transparent DOM, scoped `data-scene-presentation` window/opaque rules, pointer safety |
| Failure and recovery | WebGL 2 API gate, constructor and import failure → DOM-only, context loss/restore, 5 s timeout, 3-loss limit, 2 init attempts |
| Resources | `ResourceScope`, `SharedResourceRegistry`, `ResourceLedger`; R3F declarative disposal verified |
| Diagnostics | three diagnostic scenes, fixture gates and render lab (development and diagnostics build only); bundle script checks for duplicate three.js, StatsGl, BVH and diagnostics leakage |
| Tests | 52 new unit tests (132 in total) and 37 new browser tests (112 in total), across 6 Playwright projects on 3 owned servers |
| Evidence and documentation | 13 screenshots, 10 JSON evidence files, 1 recording (outside Git), 18 reports |

Local commits on `main` (no push) are listed in the final chat report together with the final external checkpoint. That report is the only place where those hashes are recorded, to avoid self-referential hashes.

## 3. Actual results

| Check | Result |
|---|---|
| `npm ci` / `npm ls` / `npm audit` | exit 0, lockfile unchanged / exit 0 / 0 vulnerabilities |
| lint · typecheck · test · build · check | all exit 0; **132** unit tests passed |
| `analyze:bundle` | exit 0. Initial JS+CSS **93.56 kB** gzip-9 (accepted 91.61 kB, +2.12 %; not rebased). Runtime chunk 162.41 kB (lazy). One three.js copy; no StatsGl, BVH or diagnostics in production. |
| `npx playwright test` | **112 passed, 15 skipped** (unchanged 02.2 viewport skips), **0 failed**; 0 external requests |
| renderer tests ×3 | 99/99, 0 flaky |
| persistence | canvas #1 / renderer #1 / context #1 across 7 navigations, including a real route and Back/Forward |
| GPU stress | 24 replacements and 10 cancellations: unchanged counts (owned 4, shared 2, geometries 2, programs 2); ledger created = disposed |
| context loss | real loss and restore on the same context; the latest scene was restored; bounded fallback and retry verified |
| protection | legacy and backend identical; spec unchanged; no push, deployment, Vercel, branch or worktree operation |
| checklist | PASS 119 · PARTIAL 1 · FAIL 0 · NOT VERIFIED 8 · TOTAL 128 |

## 4. Limitations

- Rendering ran only on a software renderer (SwiftShader) in Chromium. Hardware GPUs, real devices, Safari and Firefox are NOT VERIFIED.
- Hidden-tab handling was tested with a synthetic `visibilityState` only.
- Byte-level GPU memory and long sessions were not measured.
- One canvas behind the DOM cannot place 3D in front of DOM text; that composition technique is deferred.
- A browser that has the WebGL 2 API but no usable GPU downloads the runtime once before failing.
- The initial bundle grew by 1.94 kB. This needs an owner decision; the baseline was not rebased.
- The diagnostics build must never be deployed.
- Earlier risks remain open: SPA rewrite, deployment isolation, Contact API HTTP 500, assets, typography and licensing.

## 5. Final recommendation

**READY WITH DOCUMENTED CONDITIONS**: owner review of Phase 02.3 under the conditions in PHASE-02.3-ACCEPTANCE-CHECKLIST.md. Phase 02.4 has **not** been started.
