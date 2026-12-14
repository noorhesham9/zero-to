# Phase 02.3 — Acceptance Checklist

Statuses: PASS (evidence attached), PARTIAL, FAIL, NOT VERIFIED. Evidence refers to the reports in this folder, `evidence/`, and the browser and unit tests named in AUTOMATED-RENDERING-AND-REGRESSION-TESTS.md. Rendering was verified in headless Chromium 160 with **SwiftShader (software) WebGL 2**. Totals are recounted mechanically (§ Totals).

| # | Section | Requirement | Status | Evidence |
|---|---|---|---|---|
| 1 | A | Correct repository and workspace | PASS | INITIAL-STATE-AND-BASELINE.md §1 |
| 2 | A | Correct starting commit | PASS | 2ac9607db852841788950850a2cfe21e834f21f7, as delivered in 02.2 |
| 3 | A | External Git backup created | PASS | `…\phase-02.3\20261214-081525\` (LOCAL-GIT-BACKUP-AND-RECOVERY.md §1) |
| 4 | A | Backup contains current local commits | PASS | bundle heads: main 2ac9607, old-zeroto 75a0118 |
| 5 | A | Backup integrity verified | PASS | `git bundle verify` OK; `sha256sum -c` OK; bundle `5341cf16…` |
| 6 | A | Restoration verification passed | PASS | independent clone: HEAD, 31-commit history, fsck, spec, shell source, manifests, index identical |
| 7 | A | Previous backups preserved | PASS | 02.0, 02.1, 02.2 folders untouched (new folder only) |
| 8 | A | Final delivered checkpoint verified | NOT VERIFIED | performed after the delivery commits by design (a hash inside a commit would be self-referential); result recorded outside the repository and in the final chat report |
| 9 | A | Phase 00 specification unchanged | PASS | SHA-256 `093d1c73…7d61` |
| 10 | A | Historical accepted reports preserved | PASS | 71 of 72 hashes identical; the roadmap changed as authorized |
| 11 | B | Actual renderer infrastructure exists | PASS | `experience/rendering/RendererRuntime.tsx`, SHARED-CANVAS-ARCHITECTURE.md |
| 12 | B | Actual Canvas attached to the shell-owned host | PASS | `#scene-host canvas` (layers and lifecycle specs) |
| 13 | B | One primary live renderer during normal operation | PASS | `rendererCreations` 1 across all navigations |
| 14 | B | One primary live WebGL context | PASS | context id 1; same context object marker |
| 15 | B | Canvas identity persists across scene changes | PASS | `renderer-persistence.json` (7 navigations) |
| 16 | B | Renderer identity persists | PASS | renderer id 1 throughout |
| 17 | B | Context identity persists during ordinary navigation | PASS | `getContext("webgl2")` returns the marked object throughout |
| 18 | B | StrictMode lifecycle safe | PASS | dev-server test: 1 renderer, 1 canvas |
| 19 | B | Final shutdown safe | PASS | canvas removed, context lost, renderer released, resources 0 |
| 20 | C | Typed scene contract | PASS | `scenes/contracts.ts`; SCENE-CONTRACT-AND-REGISTRY.md |
| 21 | C | Scene Registry | PASS | `SceneRegistry.ts`; 7 unit tests |
| 22 | C | Scene Director | PASS | `SceneDirector.ts`; 17 unit tests |
| 23 | C | Lazy scene loading | PASS | one chunk per diagnostic scene, loaded on first request |
| 24 | C | Controlled preparation | PASS | `prepare()` with signal and scope |
| 25 | C | Activation | PASS | enter → active, camera and loop applied |
| 26 | C | Active update behaviour | PASS | scene B `update()` drives continuous frames (55/s) |
| 27 | C | Scene exit | PASS | `exit(reason)` once per activation (unit) |
| 28 | C | Cancellation | PASS | SCENE-CANCELLATION-AND-CONCURRENCY.md |
| 29 | C | Disposal | PASS | GPU report; ledger created = disposed |
| 30 | C | Unknown scene handling | PASS | `UnknownSceneError` → failed (unit); unregistered route id → DOM-only |
| 31 | C | DOM-only route handling | PASS | `/__render-lab/none` and `/work`: idle, resources 0 |
| 32 | D | Duplicate requests handled | PASS | 5 dedupe events, load count unchanged |
| 33 | D | Rapid navigation safe | PASS | rapid-navigation browser test |
| 34 | D | Latest valid request wins | PASS | unit + browser |
| 35 | D | Stale results cannot activate | PASS | gated A/B never activate after a newer request |
| 36 | D | Cancelled resources released | PASS | owned 9 → 7 at cancellation; timer and listener 0 |
| 37 | D | Failed preparation safe | PASS | failed, resources 0, shell usable |
| 38 | D | Failed activation safe | PASS | failed, resources 0 |
| 39 | D | Unmount during preparation safe | PASS | shutdown during gated preparation |
| 40 | D | Context loss during preparation safe | PASS | recovery spec |
| 41 | E | Camera foundation exists | PASS | `cameraFoundation.ts`; 4 unit tests |
| 42 | E | Viewport updates work | PASS | 7 viewports + landscape rotation |
| 43 | E | Aspect-ratio updates work | PASS | aspect = w/h at every viewport |
| 44 | E | Demand rendering works | PASS | loop `demand` for static scenes |
| 45 | E | Explicit invalidation works | PASS | invalidate → new frame → idle |
| 46 | E | Static scene becomes idle | PASS | 0 frames in 1 s |
| 47 | E | No duplicate render loops | PASS | 55 → 53 frames/s after 5 re-activations |
| 48 | E | Visibility handling documented and tested where possible | PARTIAL | handler tested with a synthetic `visibilityState`; real tab hiding not testable headless |
| 49 | F | Actual rendered geometry visible | PASS | framebuffer + compositor pixel orange; screenshot 01 |
| 50 | F | DOM text remains readable over the scene | PASS | text panel over the scene; hit test on h1 |
| 51 | F | Scoped transparent sections work | PASS | `data-scene-presentation="window"` |
| 52 | F | Opaque sections work | PASS | screen pixel = Editorial White over the scene; screenshot 03 |
| 53 | F | Navigation remains above the scene | PASS | hit test + z-order; screenshots 01, 05b |
| 54 | F | Dialogs remain functional | PASS | `:modal`, inert backdrop, Escape, focus return; screenshot 06 |
| 55 | F | Canvas does not block DOM controls | PASS | pointer-events none; `elementFromPoint` never the canvas |
| 56 | F | Native scrolling remains available | PASS | mouse-wheel scroll over the scene |
| 57 | F | No new horizontal overflow | PASS | 0 on the lab and 7 viewports; 02.2 sweeps still pass |
| 58 | G | WebGL initialization handled safely | PASS | WEBGL-CAPABILITY-AND-FALLBACK.md |
| 59 | G | Unsupported WebGL fallback works | PASS | missing API, null context, `--disable-webgl` browser |
| 60 | G | Scene failures do not break the shell | PASS | failed preparation/activation tests |
| 61 | G | Context-loss handling exists | PASS | listeners, suspend/resume, timer |
| 62 | G | Actual context loss verified where supported | PASS | `WEBGL_lose_context` in Chromium (software renderer) |
| 63 | G | Restoration verified where supported | PASS | same canvas, same context object, latest scene |
| 64 | G | Recovery remains bounded | PASS | 5 s timeout, 3 losses, 2 init attempts |
| 65 | G | No duplicate renderer after recovery | PASS | renderer #1 after restore; #2 only after #1 released |
| 66 | G | DOM remains usable throughout failure | PASS | navigation, project pages and contact form during failures |
| 67 | H | Ownership model documented | PASS | GPU-RESOURCE-OWNERSHIP-AND-DISPOSAL.md §1 |
| 68 | H | Scene-owned resources released | PASS | ledger totals created = disposed |
| 69 | H | Shared resources protected | PASS | ring kept across A → B, disposed at the empty route |
| 70 | H | Cancelled resources released | PASS | immediately at cancellation |
| 71 | H | Late-result resources released | PASS | `discard-late`; `lateRegistrations` 0 |
| 72 | H | Repeated cleanup safe | PASS | idempotent scopes and leases (unit) |
| 73 | H | Renderer survives ordinary scene replacement | PASS | renderer id 1 after 24 replacements |
| 74 | H | Repeated scene-switch stress executed | PASS | 2 warm-up cycles, 24 replacements, 10 cancellations |
| 75 | H | Resource-count results documented | PASS | `gpu-resource-stress.json` |
| 76 | H | No unexplained resource accumulation within tested scope | PASS | identical counts at every return to A |
| 77 | I | Actual compatible runtime versions verified | PASS | RENDERING-DEPENDENCY-VERIFICATION.md §1–2 |
| 78 | I | No unapproved stack migration | PASS | manifests and lockfile unchanged |
| 79 | I | Activated renderer module graph inspected | PASS | per-chunk packages (bundle script) |
| 80 | I | No unwanted duplicate three.js runtime | PASS | one `node_modules/three`; no console warning |
| 81 | I | StatsGl absent from runtime | PASS | not in any chunk (script fails otherwise) |
| 82 | I | No unsafe BVH usage | PASS | three-mesh-bvh not in any chunk |
| 83 | I | Initial bundle measured comparably | PASS | gzip-9: 93.56 kB vs 91.61 kB |
| 84 | I | Accepted baseline preserved or change proposed | PASS | baseline file unchanged; +1.94 kB proposed for review |
| 85 | I | Rendering runtime loaded lazily | PASS | separate chunk; never requested on public routes |
| 86 | I | Diagnostic fixtures absent from the normal public entry | PASS | bundle script + production browser test |
| 87 | I | Test dependencies absent from the production runtime | PASS | bundle script |
| 88 | I | Actual activation network evidence recorded | PASS | `activation-network-and-timings.json` |
| 89 | J | Existing routes work | PASS | routing spec, 79 public-site tests |
| 90 | J | Existing campaigns preserved | PASS | unit + home spec |
| 91 | J | Existing services preserved | PASS | unit + home spec |
| 92 | J | Existing content preserved | PASS | content-contracts unit tests unchanged |
| 93 | J | Navigation works | PASS | routing and shell specs |
| 94 | J | Mobile menu works | PASS | shell spec (mobile); mobile renderer spec |
| 95 | J | Showreel works | PASS | home spec |
| 96 | J | Contact mocked-contract tests pass | PASS | 6 × 2 (FRONTEND MOCKED CONTRACT TESTS) |
| 97 | J | No production contact requests | PASS | network guard: 0 external requests in 112 tests |
| 98 | J | Accessibility foundation preserved | PASS | landmarks, skip link, focus, dialogs specs |
| 99 | J | Responsive foundation preserved | PASS | 9-viewport sweep and 200 % text |
| 100 | J | Reduced-motion behaviour preserved | PASS | 02.2 test + continuous scene static under reduced motion |
| 101 | K | Phase 02.2 owner acceptance saved | PASS | PHASE-02.2-OWNER-ACCEPTANCE.md (103/1/0/6 = 110 recounted) |
| 102 | K | Roadmap updated | PASS | 02.2 accepted; 02.3 delivered, awaiting acceptance |
| 103 | K | All eighteen reports created | PASS | this folder |
| 104 | K | Actual rendering screenshots saved | PASS | 13 images |
| 105 | K | Lifecycle evidence saved | PASS | event logs and screenshots 12, 13 |
| 106 | K | Context-loss evidence saved | PASS | screenshots 10, 11; JSON |
| 107 | K | GPU disposal evidence saved | PASS | `gpu-resource-stress.json` |
| 108 | K | Actual test totals correct | PASS | 132 unit; 112 passed / 15 skipped browser |
| 109 | K | All remaining conditions documented | PASS | risks report; conditions below |
| 110 | L | Backend unchanged | PASS | identical fingerprints |
| 111 | L | Old-zeroto unchanged | PASS | identical fingerprints |
| 112 | L | No GitHub push | PASS | remote main 518bc68 |
| 113 | L | No Vercel operations | PASS | none performed |
| 114 | L | No deployment | PASS | none performed |
| 115 | L | No new development branches | PASS | main, old-zeroto only |
| 116 | L | No additional registered worktrees | PASS | 2 worktrees, unchanged |
| 117 | L | No cinematic asset production | PASS | diagnostic fixtures only |
| 118 | L | No final Hero implementation | PASS | none |
| 119 | L | No Hold interactions | PASS | none |
| 120 | L | No Motion Engine | PASS | no GSAP import; one R3F loop |
| 121 | L | No Phase 02.4 implementation | PASS | none |
| 122 | X | Hardware-GPU rendering and performance | NOT VERIFIED | software renderer only |
| 123 | X | Real devices (iOS, Android, tablets) | NOT VERIFIED | Chromium emulation only |
| 124 | X | Safari/WebKit and Firefox | NOT VERIFIED | Chromium only |
| 125 | X | GPU memory in bytes and long sessions | NOT VERIFIED | `renderer.info` counts objects only |
| 126 | X | Naturally occurring context loss (GPU reset, mobile backgrounding) | NOT VERIFIED | only `WEBGL_lose_context` |
| 127 | X | Screen-reader verification | NOT VERIFIED | not performed |
| 128 | X | Production hosting deep links (SPA rewrite) | NOT VERIFIED | deployment deferred (R1) |

X = honesty items outside §39 that matter for acceptance.

## Totals

Recount command (numbered rows only): `awk -F'|' '$2 ~ /^ *[0-9]+ *$/ {gsub(/^ +| +$/,"",$5); n[$5]++; t++} END {for (k in n) print k, n[k]; print "TOTAL", t}' PHASE-02.3-ACCEPTANCE-CHECKLIST.md`

PASS 119 · PARTIAL 1 · FAIL 0 · NOT VERIFIED 8 · **TOTAL 128**

## Remaining documented conditions

1. The owner reviews the proposed initial-bundle change (91.61 → 93.56 kB gzip-9, +2.12 %); `bundle-baseline.json` was not rebased.
2. Rendering verification is on a software renderer and Chromium only (items 122–126): hardware GPUs, real devices, Safari and Firefox remain verification debt.
3. Item 48 (real hidden-tab behaviour) remains PARTIAL.
4. Item 8 is completed after the commits; its result is reported in the final chat report (outside the repository).
5. The diagnostics build (`dist-diagnostics/`, render lab, diagnostics globals) must never be deployed.
6. Deployment (SPA rewrite, R01) and backend (R02) risks remain open and deferred.
