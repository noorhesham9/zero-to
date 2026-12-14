# Phase 02.3 — Automated Rendering and Regression Tests

> **FRONTEND MOCKED CONTRACT TESTS — NOT LIVE BACKEND VERIFICATION.** Contact tests intercept the Contact API inside the browser; no request reaches the production backend and no e-mail is sent. The network guard aborts every non-local request and fails the test if one was attempted.

## 1. Final commands (2026-12-14, final validation)

| Command | Result |
|---|---|
| `npm ci` (in place) | exit 0; `package-lock.json` unchanged (`sha256sum -c` OK) |
| `npm ls` | exit 0 |
| `npm audit` | found 0 vulnerabilities |
| `npm run lint` | exit 0 (0 errors, 0 warnings) |
| `npm run typecheck` | exit 0 |
| `npm run test` | **132 passed** (8 files) |
| `npm run build` | exit 0 (warning: the lazy runtime chunk is > 500 kB raw; expected, see performance report) |
| `npm run check` | exit 0 |
| `npm run analyze:bundle` | exit 0 (+2.12 % vs the accepted baseline, below the 5 % review threshold; not rebased) |
| `npx playwright test` | **112 passed, 15 skipped, 0 failed** (1.1 min) |
| renderer projects `--repeat-each=3` | **99 passed, 0 flaky** (33 tests × 3) |

## 2. Existing tests preserved

All 80 Phase 02.2 unit tests and all 75 Phase 02.2 browser tests are unchanged and pass, except one deliberate change: `foundation-dependencies.test.ts › resolves Drei 9 through a dynamic import` now has an explicit 30 s timeout (its assertions are unchanged). Reason: the first cold run of the starting baseline timed out at 5,167 ms against Vitest's 5,000 ms default while the import itself succeeds (INITIAL-STATE-AND-BASELINE.md §5).

The existing shell test "no canvas or WebGL" still passes in the production build, where no scene is registered.

## 3. Tests added

Unit (52 new, Node environment):

| File | Tests | Covers |
|---|---|---|
| `scene-director.test.ts` | 17 | idle start, activation, replacement with deferred disposal, de-duplication, latest-wins with slow load, cancelled preparation and late result, failed preparation and explicit retry, failed activation, unknown id, DOM-only route, return to the active scene, back to an earlier scene, shutdown, context loss during preparation, view-commit disposal, interleaved stress, hook errors |
| `resource-ownership.test.ts` | 9 | ownership and reverse order, repeated disposal, late registration, listener/timer cleanup, error collection, real three.js `dispose` events, shared leases, repeated lease release, cancelled-scope leases |
| `renderer-state.test.ts` | 12 | initialization path, unsupported API, bounded retry after release, import failure retry, context loss/restore, restore timeout, loss limit, ignored events, final shutdown, controller notifications, API check without a context |
| `scene-registry-and-camera.test.ts` | 14 | registration without loading, lazy resolution, duplicates, unknown ids, stable frozen identity, subscriptions, empty production registry, route → scene mapping (static, params, unknown, unregistered), camera default, merge/validation, ownership transfer, aspect |

Browser (37 new):

| Project | Spec | Tests |
|---|---|---|
| chromium-desktop + chromium-mobile (production build, :4317) | `renderer-production.spec.js` | 2 × 2: runtime never requested on the 6 public routes, host `dormant`, no canvas, no diagnostics globals; render lab absent (Not found), no diagnostic strings in the entry JS |
| rendering-desktop (diagnostics build, :4318) | `lifecycle.spec.js` | 10 |
| 〃 | `layers.spec.js` | 4 |
| 〃 | `recovery.spec.js` | 7 |
| 〃 | `scheduling.spec.js` | 6 |
| 〃 | `resources.spec.js` | 1 (24 replacements + 10 cancellations) |
| rendering-mobile (Pixel 7 emulation, :4318) | `mobile.spec.js` | 3 |
| rendering-webgl-disabled (`--disable-webgl --disable-webgl2`, :4318) | `webgl-disabled.spec.js` | 1 |
| rendering-strict-mode-dev (Vite dev server, :4319) | `strict-mode.spec.js` | 1 |

Totals: 79 tests in the two public-site projects (75 + 4) + 33 renderer tests = **112**. An opt-in `rendering-evidence` project (`evidence.recording.js`, enabled only by `ZT_EVIDENCE_DIR`) captured the screenshots, JSON and the recording; it is not part of the normal run.

## 4. Tests changed

- `playwright.config.js`: three Playwright-owned servers (4317 production, 4318 diagnostics build, 4319 dev server), each `reuseExistingServer: false`; the public-site projects ignore `tests/e2e/rendering/`.
- `fixtures.js`, `helpers.js` and all Phase 02.2 specs: unchanged.

## 5. Browser environments

Playwright 1.66.0 Chromium 160.0.8195.19 headless. WebGL 2 through **SwiftShader** (software): "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)". Functional rendering verification, not hardware-GPU performance. Desktop Chrome profile (1280×720) and Pixel 7 emulation (412×839, DPR 2.625). No WebKit/Safari, Firefox or real devices.

## 6. Actual rendering evidence vs mocked behaviour

- **Real:** WebGL 2 contexts, three.js rendering, framebuffer reads (`gl.readPixels` after a synchronous render), compositor pixels from page screenshots, `WEBGL_lose_context` loss and restoration, browser-level WebGL disable, StrictMode double effects in the dev server.
- **Injected (labelled in test names):** `getContext` returning null, a missing `WebGL2RenderingContext`, an aborted runtime chunk, a held runtime chunk, fixture gates that delay or fail scene loading/preparation/activation, synthetic `visibilityState`.
- **Unit:** the director, resources, renderer state and camera are tested without WebGL (pure logic, plus real three.js objects without a renderer). No GPU behaviour is claimed from unit tests.

## 7. Skips (15, unchanged from Phase 02.2)

Mobile menu × 3 (desktop project), desktop navigation `aria-current` (mobile), sticky stacking under reduced motion (mobile), responsive sweep × 9 (mobile; the sweep sets its own sizes), 200 % text (mobile). No renderer test is skipped; none is silently skipped when WebGL is unavailable (the renderer tests assert actual rendering).

## 8. Failures found and fixed during the phase

| Failure | Cause | Fix |
|---|---|---|
| lab route crashed: "Cannot read properties of undefined (reading 'listeners')" | `SceneRegistry.subscribe` passed unbound to `useSyncExternalStore` | bound arrow property |
| re-registering the same definition threw | the registry stored a frozen copy, so identity differed | store and freeze the same object |
| unit route mapping returned null | test used `matchRoutes` (handle on `match.route`) | test maps to the `useMatches` shape |
| unit camera reset `[-0, -0, -1]` vs `[0, 0, -1]` | signed zero | `toBeCloseTo` |
| browser "stale scene" test expected `[C]` | ungated B legitimately activated before C was requested | assert A (gated, stale) never activates and C is last |
| injected-failure test counter 0 | `page.goto` reloads the page (init script re-runs) | assert before the reload; 0 attempts after it |
| lint errors on R3F JSX props | `react/no-unknown-property` does not know three.js props | rule off for `src/experience/**/*.tsx` only (TypeScript checks the props) |
| lint scanned `dist-diagnostics/` | new build output | added to ESLint ignores and `.gitignore` |

## 9. Artefacts

Traces and screenshots on failure only (`client/test-results/`, git-ignored). Evidence screenshots and JSON were copied to `evidence/`; the recording is stored outside Git (VISUAL-AND-RUNTIME-EVIDENCE.md).
