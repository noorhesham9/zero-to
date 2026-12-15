# Phase 02.6 — Corrective Changes and Decision Log

## 1. Product corrections

| # | Defect | Cause | Files (`client/src/experience/`) | Regression evidence |
|---|---|---|---|---|
| C1 | automatic quality could not recover on ordinary displays | absolute headroom rule below the refresh interval | `quality/controller.ts`, `quality/sampler.ts`, `quality/cadenceProbe.ts` (new), `rendering/RendererRuntime.tsx` | `quality-refresh-and-demand.test.ts`, `hardware-quality.smoke.js` |
| C2 | sustain timers were reset on a busy main thread | gaps measured at delivery time | `quality/controller.ts` | repeated slow-frame test |
| C3 | active demand-rendered motion was not sampled | only continuous scenes were measured | `rendering/demandStream.ts` (new), `rendering/renderBridge.ts`, `rendering/RendererRuntime.tsx` | `sampling.spec.js`, `quality-hardening.spec.js` |
| C4 | demand motion rendered every second display frame (since Phase 02.4) | invalidation served one frame late | `rendering/RendererRuntime.tsx`, `motion/gsapRuntime.ts` | `sampling.spec.js` (144 renders for 145 changes; before 73) |
| C5 | a quality change during scene preparation was lost | late subscription | `quality/bindSlotToQuality.ts` (new), `assets/VariantSlot.ts`, both diagnostic asset scenes | `transition-quality.spec.js`, unit test |
| C6 | deleting cached assets after a context restoration touched the dead context | stale three.js dispose listeners | `assets/AssetManager.ts` | Gate D browser and unit tests |
| C7 | **diagnostics only:** a cancelled scene preparation that settled late could overwrite the published information of the active scene | information published during `prepare()` and cleared by scene id | `diagnostics/assetLabState.ts`, both diagnostic asset scenes | unit test; repeated journey |
| C8 | up to 42 px of horizontal overflow on public pages at 320, 360 and 768 px with 200 % text | long words set the minimum column width; footer links did not wrap | `client/src/styles/sections.css`, `client/src/styles/shell.css` | `shell.spec.js` at five widths; 55 page layouts compared at normal text size: none changed |
| C9 | a scene at about 1 fps never lowered its quality | every interval above 1 s counted as a pause and restarted the 12-frame warm-up; windows slower than about 2.5 fps could not become valid | `quality/sampler.ts`, `quality/controller.ts` | 7 unit tests fail without the correction; two browser tests (about 1 fps and 0.5 fps) |
| C10 | a required asset that never answers kept its scene pending without limit | no waiting limit existed | `assets/AssetManager.ts`, `assets/contracts.ts`, `scenes/SceneDirector.ts` | 5 unit tests; a browser test with a silent server |
| C11 | two unrelated updates could look like consecutive motion frames | GSAP's clock sleeps while idle and wakes one tick later, however long the pause was | `rendering/demandStream.ts`, `rendering/RendererRuntime.tsx` | unit test; `sampling.spec.js` under load |
| C12 | an asset requested again right after a cancellation (for example a quick context loss and restoration) could leave the cache index while in use, so it was never evicted | the cancelled load removed "its" cache key even when a newer entry had taken it; resources finished after the end of a load were also kept | `assets/AssetManager.ts` | 2 unit tests fail without the correction; Gate D browser test |
| C13 | every scene transition left two finished animations in memory for the rest of the session (about 8 kB per scene change) | GSAP's context keeps each animation created in it; the transition scope lives as long as the page | `motion/MotionScope.ts` | 2 unit tests fail without the correction; memory levels off over 200 scene cycles |

C7 affected only what the laboratory reported. Rendering, ownership and the production build were correct.

## 2. Test corrections (no assertion weakened, no retry, no new skip)

| # | Test | Change | Reason |
|---|---|---|---|
| T1 | hold, stress, mobile, strict-mode | wait for full visible progress instead of a fixed time | a hold advances on delivered frames |
| T2 | hold cancellation matrix | 2 s charge instead of 0.4 s; state recorded inside the page at release | states shorter than one round trip were missed |
| T3 | hold, modal test | wait until the first dialog is closed; poll the cancel reason | the second request arrived before the close event (seen in Edge) |
| T4 | hold, lost capture | a 2 px pointer move after `releasePointerCapture` | the browser reports a lost capture before the next pointer event |
| T5 | `unified.spec.js` | "more than 20 frames" became "every display frame with motion is rendered" | the old value measured machine speed; the new one is stricter |
| T6 | journey | 60 s restoration limit through the existing diagnostics override | screenshots could take longer than the 5 s limit, which has its own tests |
| T7 | `quality-engine.test.ts` | last slow feed 6500 → 2000 ms, assertions unchanged | the earlier feed also triggered the new rollback |
| T8 | `assets/stress.spec.js` | adds the expanded matrix (`ZT_STRESS=full`) and route interruptions; repeated scope closes are bounded by the number of late discards | required matrix |
| T9 | `transition-quality.spec.js` | tier changes are applied from progress notifications instead of once per frame | a slow frame could jump over the trigger window; the transition itself had finished correctly |
| T10 | `sampling.spec.js` | waits until start-up rendering is idle; "sparse" means display frames without an invalidation | start-up frames and slow ticks were counted as motion |
| T11 | `mobile.spec.js` | the finger rests before it lifts, and scrolling settles before the next swipe | momentum depended on the frame rate |
| T12 | `stress.spec.js` | 2.4 s charge instead of 1.2 s; longer wait for full progress | as T2 |
| T13 | `shell.spec.js` | 200 % text checked at 320, 360 and 768 px in addition to 390 and 1280 px | gap that had hidden C8 |
| T14 | `assets/quality.spec.js`, slow frames | looks for the tier change itself and checks the cooldown between every pair of changes | a later scale step inside Lite could already be the last entry; the new cooldown check is stricter |
| T15 | `transitions.spec.js`, newer navigation | the second navigation is issued inside the page while the transition runs | a round trip could take longer than the 0.9 s transition |
| T16 | `sampling.spec.js`, hold-driven motion | waits until the scene's own 3 s entry animation has ended; afterwards exactly 0 frames are allowed (before: 1) | ambient frames had been counted as hold frames |
| T17 | `assets/loading.spec.js`, three tests | progress is sampled inside the page; the tier is fixed after the automatic limit was checked; installed browsers choose the tier explicitly | slow round trips; justified automatic change to Lite on an overloaded machine; Edge renders on the real GPU |
| T18 | `hold.spec.js`, early release | the release is triggered inside the page at the first frame above 30 % | a round trip could outlast the rest of the 1.6 s charge |
| T19 | `fixtures.js`, network guard | a cancelled request for the page icon is accepted like cancelled images, but only if the icon loaded at another moment of the same test | Edge requests the icon and cancels it when a test leaves the page; headless Chromium never requests it. Checked: an icon that never loads still fails the test |
| T20 | `hold.spec.js`, modal test (completes T3) | also waits until the page has handled the dialog's `close` event | the element is hidden shortly before that event runs |

## 3. New verification tools

`sampling`, `quality-hardening`, `transition-quality` and `journey` specs; `hardware-quality.smoke.js`; `foundation-soak.mjs`; `compat/firefox-smoke.mjs`; an optional GPU load in the diagnostic composition scene.

## 4. Decisions

| Decision | Reason |
|---|---|
| Keep the downgrade rule strict; do not relax it by the estimated refresh rate | the first attempt hid real slowness |
| Accept a conservative tier (Balanced) below 55 Hz | such a display cannot prove the High budget |
| Waiting limits: 20 s without progress, 90 s per asset, 120 s per scene; all configurable | bounded, yet a slow transfer that still delivers data is not cut off early |
| Keep the 5 s restoration limit and 3 losses per page load | both verified; readable content is always available |
| Keep frame-driven hold progress | completion always matches visible progress |
| Do not download Playwright's Firefox and WebKit builds | it needs explicit permission; the installed Firefox was tested instead |
| Record two rare test failures of the final critical runs as R34 instead of correcting them | the owner closed the test scope; neither is a critical product defect; AUTOMATED-REGRESSION-AND-STABILITY-REPORT.md section 6 |
| Correct the Phase 02.5 classification of the WebGL warning here | historical reports stay unchanged |

## 5. Superseded runs

Earlier full runs do not count, because corrections followed them:

| Run | Passed | Failed | Cause |
|---|---:|---:|---|
| First run after Gates A to E | 230 | 1 | early-release test edit (T2) |
| First final series, run 1 (series then stopped) | 230 | 3 | T2, T6, and a network change of the test machine (`ERR_NETWORK_CHANGED`) |
| Second final series, runs 1 and 2 | 233 each | 0 | — |
| Second final series, run 3 | 232 | 1 | T9 |
| Second final series, run 4 | 229 | 4 | T10 (two), T11, T12 |
| Critical suites, 10 repetitions | 376 | 4 | T9 |
| Third final series, runs 1, 2 and 4 | 233 each | 0 | — |
| Third final series, run 3 | 232 | 1 | T15 |
| Fourth final series, runs 1 and 2 | 236 each | 0 | — |
| Fourth final series, run 3 (series then stopped) | 235 | 1 | C12 |
| Fifth final series, runs 1 to 3 | 236 each | 0 | — |
| Fifth final series, critical suites, 10 repetitions | 629 | 1 | T16 |
| Sixth series, run 1 (series then stopped) | 235 | 1 | T18 |
| Seventh series, Edge | 108 | 3 | T19 (two), T20 (one) |
| Fifth final series, Edge | 109 | 2 | T17 |
| Third final series, critical suites, 10 repetitions | 547 | 3 | C11 (one), T14 (one), C9 (one) |

C7 was found when the journey was repeated separately. Only runs after the last correction count in AUTOMATED-REGRESSION-AND-STABILITY-REPORT.md.
