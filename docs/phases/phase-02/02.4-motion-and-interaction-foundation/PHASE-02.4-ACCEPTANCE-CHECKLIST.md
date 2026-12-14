# Phase 02.4 — Acceptance Checklist

Statuses: PASS (evidence attached), PARTIAL, FAIL, NOT VERIFIED. Browser verification in headless Chromium 160 (SwiftShader) unless marked hardware. Totals recounted mechanically (§ Totals).

| # | Section | Requirement | Status | Evidence |
|---|---|---|---|---|
| 1 | A | Correct repository, workspace and starting commit (942bcb0) | PASS | INITIAL-STATE-AND-BASELINE.md |
| 2 | A | Pre-phase external backup created and restore-verified | PASS | LOCAL-GIT-BACKUP-AND-RECOVERY.md §1–2 |
| 3 | A | Previous backups preserved; 02.3 final checkpoint independently re-confirmed | PASS | §3 of the backup report |
| 4 | A | Final delivered checkpoint verified | NOT VERIFIED | done after the delivery commits by design; result in the final chat report |
| 5 | A | Phase 00 specification unchanged | PASS | SHA-256 093d1c73… |
| 6 | A | Historical accepted documentation preserved | PASS | 73 of 74 hashes identical; roadmap updated as authorized |
| 7 | B | Phase 02.3 owner acceptance recorded (119/1/0/8 historical; 120/1/0/7 consolidated with re-confirmed item-8 evidence) | PASS | PHASE-02.3-OWNER-ACCEPTANCE.md |
| 8 | B | Hybrid Composition scope amendment recorded | PASS | docs/decisions/2026-12-14-HYBRID-COMPOSITION-SCOPE-AMENDMENT.md |
| 9 | B | Roadmap updated | PASS | 02.3 accepted; 02.4 delivered, awaiting acceptance; 02.5–02.6 pending |
| 10 | B | Starting baseline validated | PASS | 132 unit, 112/15/0 browser, 93.56 kB |
| 11 | C | Hardware GPU smoke test on a physical GPU | PASS | HARDWARE-GPU-SMOKE-TEST.md (GTX 1650 SUPER, Chrome 159) |
| 12 | C | Hardware: scenes render, persistence, drawing, resize, demand, continuous | PASS | `hardware-gpu-smoke.json` |
| 13 | C | Hardware: tab switch suspends and resumes | PASS | unmodified Chrome, 3/3 runs |
| 14 | C | Hardware: replacement, cancellation, context loss | PASS | same |
| 15 | C | Hardware verification beyond one desktop GPU | NOT VERIFIED | one configuration only |
| 16 | D | Real GSAP execution | PASS | unified/composition/scroll browser tests; unit (Node) |
| 17 | D | Timeline create/start/pause/resume/reverse/seek/progress/cancel/complete | PASS | unified.spec |
| 18 | D | Timeline ownership and scoped cleanup (gsap.context, no global kills) | PASS | GSAP-TIMELINE-LIFECYCLE.md |
| 19 | D | Kill vs revert distinguished | PASS | lifecycle report; unit; scroll cleanup |
| 20 | D | Completed timelines do not accumulate | PASS | fix + transitions stress (owned = reference) |
| 21 | D | Flip compatibility | PASS | unified.spec Flip test |
| 22 | D | GSAP absent from the normal public build | PASS | analyze:bundle packages |
| 23 | E | Unified scheduling without competing loops | PASS | one ticker listener; scheduler unit; frame subscribers 0 |
| 24 | E | DOM-only motion with no canvas | PASS | unified.spec (renderer dormant) |
| 25 | E | DOM motion when WebGL is unavailable or lost | PASS | unified.spec |
| 26 | E | Demand-renderer integration and idle after motion | PASS | > 20 frames during, 0 after |
| 27 | E | DOM-only motion does not wake the GPU | PASS | renderRequests 0 |
| 28 | E | No invalidation after scene disposal | PASS | transitions ownership test |
| 29 | E | Hidden document behaviour | PARTIAL | renderer: real tab switch (hardware); motion/holds: synthetic visibility + GSAP rAF |
| 30 | E | Synchronous-wake subscription defect fixed | PASS | regression unit test fails on old order |
| 31 | F | Normalized progress contract | PASS | NORMALIZED-PROGRESS-CONTRACT.md; unit |
| 32 | F | Invalid values defined (NaN rejected, clamp) | PASS | unit |
| 33 | F | One progress → DOM transform, opacity, CSS var, 3D position, scale, camera, material, masks | PASS | unified + composition specs |
| 34 | F | Determinism at 0/.25/.5/.75/1 and backward seek | PASS | unit + browser |
| 35 | G | Property ownership, priority, preemption, transfer | PASS | unit |
| 36 | G | Hold interrupts ambient | PASS | ownership lab |
| 37 | G | Scroll while hold owns properties | PASS | denied on owned property, granted elsewhere |
| 38 | G | Navigation and modal interrupt holds | PASS | hold.spec |
| 39 | G | New transition interrupts older | PASS | transitions.spec |
| 40 | G | Scene disposal cancels scene timelines; late callbacks harmless | PASS | transitions.spec; unit guards |
| 41 | G | Unrelated DOM controls keep working | PASS | ownership lab |
| 42 | H | ScrollTrigger on native scroll (no hijack, no Lenis) | PASS | scroll.spec |
| 43 | H | Pinning, scrubbing, forward/reverse, fast scroll | PASS | scroll.spec |
| 44 | H | Wheel and touch scrolling | PASS | scroll.spec, mobile.spec (raw touch drags) |
| 45 | H | Scrollbar dragging | PARTIAL | programmatic jumps (no draggable scrollbar headless) |
| 46 | H | Resize, direct entry, Back/Forward, anchors | PASS | scroll.spec |
| 47 | H | Route change during pin: triggers, spacers, layout cleaned | PASS | scroll.spec |
| 48 | H | Menu during the sequence | PASS | mobile.spec |
| 49 | H | Reduced motion: no pin, content reachable | PASS | scroll.spec |
| 50 | I | Transition contract bound to director tokens | PASS | TECHNICAL-TRANSITION-LIFECYCLE.md; unit |
| 51 | I | Destination prepared without replacing; no transition on disposed resources | PASS | out phase before commit |
| 52 | I | Latest request wins; obsolete never commits | PASS | transitions.spec + unit |
| 53 | I | Failed destination safe; context loss interrupts | PASS | transitions.spec |
| 54 | I | Single renderer through 30 transitions | PASS | identity 1/1/1 |
| 55 | J | Input ownership (pointer id, keyboard, multi-touch) | PASS | unit + hold/mobile specs |
| 56 | J | Pointer capture, capture loss, release outside, pointercancel | PASS | hold/mobile specs |
| 57 | J | Keyboard Space/Enter, auto-repeat ignored | PASS | hold.spec |
| 58 | J | Restrictions only on the control | PASS | CSS scoped to `.hold-control` |
| 59 | J | Accessible alternatives for every hold | PASS | hold.spec |
| 60 | J | Pen input | NOT VERIFIED | same Pointer Events path; no pen emulation |
| 61 | K | One hold machine, three distinct policies | PASS | HOLD-STATE-MACHINE.md; unit |
| 62 | K | Create: persistent completion after release | PASS | real 1.6 s browser + unit |
| 63 | K | Decode: temporary reveal, restores on release | PASS | browser + unit |
| 64 | K | Transform: temporary, distinct identity, provisional timing | PASS | browser + unit |
| 65 | K | Restoration from current progress; re-press resumes | PASS | browser (exact) + unit |
| 66 | K | Milestones 0.4/0.8/1.2 s; no duplicate completion | PASS | browser + unit |
| 67 | K | Deterministic clock; hidden time cannot complete | PASS | unit (step clamp) |
| 68 | K | Complete applicable cancellation matrix | PASS | HOLD-CANCELLATION-AND-RESTORATION-MATRIX.md |
| 69 | K | Boundary before/at/after; late callbacks; StrictMode | PASS | unit; dev-server test |
| 70 | K | No temporary reveal ever stuck; completed create never restored on release | PASS | matrix |
| 71 | L | Hybrid Composition implemented (not documentation only) | PASS | HYBRID-COMPOSITION-ARCHITECTURE.md |
| 72 | L | Object behind selected typography and in front of other typography, simultaneously | PASS | pixel evidence (white 0 vs 1,754) |
| 73 | L | Decorative background layer behind the object | PASS | occlusion proof (391 → 24 orange px) |
| 74 | L | Moving overlap synchronized by one progress (forward, reverse, pause, seek) | PASS | composition.spec; recording |
| 75 | L | Mask matches the rendered silhouette | PASS | framebuffer checks at many positions |
| 76 | L | Responsive (320–1920, landscape, 200 % text), no overflow | PASS | 9 viewport tests |
| 77 | L | Semantic text, hit testing, decorative layers inert | PASS | composition.spec |
| 78 | L | DOM-only fallback and context-loss behaviour | PASS | composition.spec |
| 79 | L | Reduced-motion composition | PASS | composition.spec |
| 80 | L | One shared renderer preserved | PASS | no new canvas/renderer/target |
| 81 | L | Composition verified in Safari/Firefox | NOT VERIFIED | Chromium only |
| 82 | M | Reduced motion initial and live change | PASS | REDUCED-MOTION-AND-FAILURE-INTEGRATION.md |
| 83 | M | Context loss: motion, holds, composition resolve safely; no auto-resume | PASS | specs |
| 84 | M | Typed motion event contract | PASS | events.ts; logs in tests |
| 85 | N | Diagnostics labs A–E exercise the real infrastructure | PASS | motion lab |
| 86 | N | No diagnostics in the production build | PASS | analyze:bundle + production spec |
| 87 | O | GPU disposal preserved (02.3 stress repeated) | PASS | gpu-resource-stress.json |
| 88 | O | Motion stress minimums met, counters back to reference | PASS | MOTION-AND-INTERACTION-STRESS-TESTS.md |
| 89 | O | GPU memory in bytes | NOT VERIFIED | object counters only |
| 90 | P | No dependency changes or upgrades | PASS | manifests unchanged |
| 91 | P | Single three.js runtime; no StatsGl/BVH | PASS | analyze:bundle |
| 92 | P | Initial bundle measured comparably | PASS | 93.62 kB (+0.07 %) |
| 93 | P | No unapproved baseline rebase | PASS | baseline = owner-accepted 93.56 kB |
| 94 | P | Deferred motion chunks measured | PASS | PERFORMANCE-AND-BUNDLE-REPORT.md §4 |
| 95 | P | Long tasks during scroll, Lighthouse/Web Vitals | NOT VERIFIED | not profiled |
| 96 | Q | Existing regression coverage preserved and passing | PASS | 168 passed, 15 skipped, 0 failed |
| 97 | Q | Contact mocked-contract tests pass; no production requests | PASS | network guard |
| 98 | Q | New motion suites repeated ×3 | PASS | final run after fixes: 171/171 (57 × 3), 0 flaky; an earlier run found 2 failures (1 real defect, fixed) |
| 99 | R | All 24 reports created | PASS | this folder |
| 100 | R | Visual evidence and recordings captured (incl. dedicated composition recording) | PASS | VISUAL-AND-RECORDING-EVIDENCE.md |
| 101 | S | Backend unchanged | PASS | fingerprints |
| 102 | S | Old-zeroto unchanged | PASS | fingerprints |
| 103 | S | No push, no Vercel, no deployment | PASS | none performed |
| 104 | S | No new branches or worktrees | PASS | main, old-zeroto; 2 worktrees |
| 105 | S | No final art, Hero, Living Zero, final transitions, audio | PASS | diagnostic fixtures only |
| 106 | S | Phase 02.5 not started | PASS | no asset manager or quality engine |

## Totals

Recount command (numbered rows only): `awk -F'|' '$2 ~ /^ *[0-9]+ *$/ {gsub(/^ +| +$/,"",$5); n[$5]++; t++} END {for (k in n) print k, n[k]; print "TOTAL", t}' PHASE-02.4-ACCEPTANCE-CHECKLIST.md`

PASS 98 · PARTIAL 2 · FAIL 0 · NOT VERIFIED 6 · **TOTAL 106**

## Remaining documented conditions

1. Item 4 (final checkpoint) is completed after the commits; result reported outside the repository.
2. Hardware verification covers one desktop GPU; motion and composition were measured on SwiftShader (items 15, 29).
3. Safari, Firefox, real devices, pen input, GPU memory in bytes, long tasks and Web Vitals remain verification debt (items 60, 81, 89, 95).
4. Scrollbar dragging verified only through equivalent programmatic jumps (item 45).
5. The diagnostics build must never be deployed.
6. Deployment (SPA rewrite, R01) and backend (R02) risks remain open and deferred.
