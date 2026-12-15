# Phase 02.6 — Acceptance Checklist

PASS: sufficient actual evidence. PARTIAL: some verification, incomplete coverage. FAIL: requirement violated. NOT VERIFIED: not tested or not testable here. "R" numbers refer to CONSOLIDATED-FOUNDATION-RISK-REGISTER.md, "C" numbers to CORRECTIVE-CHANGES-AND-DECISION-LOG.md.

| # | Section | Requirement | Status | Evidence |
|---|---|---|---|---|
| 1 | Preservation | Correct repository, workspace, branch and starting commit (`1070995`) | PASS | INITIAL-STATE-AND-BASELINE.md |
| 2 | Preservation | Verified external backup before any change, with an actual restore | PASS | LOCAL-GIT-BACKUP-AND-RECOVERY.md §1 |
| 3 | Preservation | Earlier checkpoints preserved and checked | PASS | same, 102 checksums of the Phase 02.5 checkpoint |
| 4 | Preservation | Final checkpoint created and restored | NOT VERIFIED | made after the last commit by design; the result is in the checkpoint's `RECOVERY.md` and the final message |
| 5 | Preservation | Master Specification unchanged | PASS | LEGACY-BACKEND-AND-DEPLOYMENT-PROTECTION.md §1 |
| 6 | Records | Phase 02.5 owner acceptance recorded; its totals (84 / 4 / 0 / 7) kept | PASS | `PHASE-02.5-OWNER-ACCEPTANCE.md` |
| 7 | Records | Roadmap updated; Phase 03 not authorized | PASS | `PHASE-02-IMPLEMENTATION-ROADMAP.md` |
| 8 | Install | Fresh `npm ci` in the workspace | PASS | CLEAN-INSTALL-AND-REPRODUCIBILITY.md |
| 9 | Install | Manifests and lockfile unchanged; no forced install | PASS | same |
| 10 | Install | Two byte-identical production builds | PASS | same; 36 files |
| 11 | Install | Baseline results recorded before corrections | PASS | INITIAL-STATE-AND-BASELINE.md §2 |
| 12 | Architecture | Subsystem map, ownership, no import cycles, one frame loop | PASS | FOUNDATION-ARCHITECTURE-AND-TRACEABILITY.md |
| 13 | Architecture | Traceability of all seven sub-phases and 02.4A | PASS | same §3 |
| 14 | Gate A | Defect reproduced and cause identified | PASS | AUTOMATIC-QUALITY-UPGRADE-AND-REFRESH-RATE.md |
| 15 | Gate A | Refresh-aware upgrade with trial and rollback | PASS | same; unit tests |
| 16 | Gate A | Real automatic Balanced → High → Ultra on hardware | PASS | `02.6-hardware-gate-a-recovery.json` |
| 17 | Gate A | Real rollback and lock of a tier the GPU cannot hold | PASS | `02.6-hardware-gate-a-rollback-lock.json` |
| 18 | Gate A | Policy tests for 30, 60, 75, 90, 120 and 144 Hz | PASS | unit tests; synthetic |
| 19 | Gate A | Real displays other than 75 Hz | NOT VERIFIED | no such display available (R18) |
| 20 | Gate B | Active demand motion is measured | PASS | ACTIVE-DEMAND-RENDERING-AND-SAMPLING.md; 240 of 240 frames |
| 21 | Gate B | Idle, single and sparse updates cause no downgrade | PASS | `sampling.spec.js` |
| 22 | Gate B | Scroll-, hold- and reverse-driven motion | PASS | `sampling.spec.js` |
| 23 | Gate B | A real slow load during demand motion lowers the tier | PASS | `02.6-hardware-gate-b.json` |
| 24 | Gate B | Hidden tab, context loss, reduced motion | PASS | same report; visibility through synthetic events |
| 25 | Quality | Hysteresis, cooldown, caps, oscillation lock, preferences, storage failure | PASS | ADAPTIVE-QUALITY-HARDENING-REPORT.md |
| 26 | Quality | Extremely slow rendering (about 1 fps) lowers the tier | PASS | same §3 (C9) |
| 27 | Quality | Thresholds tuned for final scenes | PARTIAL | provisional values, diagnostic loads only (R7); 03.8 and 12 |
| 28 | Gate C | All 15 scenarios for quality changes around a transition | PASS | ACTIVE-SCENE-TRANSITION-QUALITY-VERIFICATION.md |
| 29 | Gate C | No outdated scene, variant, lease or timeline | PASS | same |
| 30 | Gate D | Warning reproduced, cause identified | PASS | WEBGL-CONTEXT-RESTORATION-WARNING-INVESTIGATION.md |
| 31 | Gate D | Corrected without suppressing any message | PASS | 0 `INVALID_OPERATION` in all runs and soaks |
| 32 | Gate D | Repeated loss and restoration without growth | PASS | same; soaks with 3 losses each |
| 33 | Gate E | Product and test causes separated by measurement | PASS | HOLD-STABILITY-ROOT-CAUSE-AND-CORRECTION.md |
| 34 | Gate E | 1.6 s hold tested in real time; never completes early | PASS | "real timing" group in `hold.spec.js` |
| 35 | Gate E | Critical suites at least ten times | PARTIAL | AUTOMATED-REGRESSION-AND-STABILITY-REPORT.md |
| 36 | Gate E | Three full runs with normal concurrency after the final change | PASS | same |
| 37 | Motion | Timelines, reversal, seek, ownership, late callbacks | PASS | MOTION-INTERACTION-AND-SCROLL-REGRESSION.md |
| 38 | Motion | ScrollTrigger: pin, reverse, resize, history, touch, keyboard | PASS | same |
| 39 | Motion | Create persists; Decode and Transform restore | PASS | `hold.spec.js`; 30 cycles each in the stress run |
| 40 | Motion | Finished animations are released | PASS | C13; unit tests |
| 41 | Scenes | One canvas, renderer and context through all tests | PASS | SHARED-CANVAS-AND-SCENE-LIFECYCLE-REGRESSION.md |
| 42 | Scenes | Cancellation, latest request wins, failure and retry | PASS | same |
| 43 | Assets | GLB, glTF, KTX2, HDR, image loading and fallbacks | PASS | ASSET-MANAGEMENT-AND-RESOURCE-OWNERSHIP-REGRESSION.md |
| 44 | Assets | Shared ownership, cancellation, cache and eviction | PASS | same (C6, C12) |
| 45 | Assets | Waiting for an asset that never answers is bounded | PASS | same §4 (C10) |
| 46 | Network | Slow, interrupted, unknown size, failed dependencies | PASS | same; `loading.spec.js` |
| 47 | Network | Interrupted download of a page or engine chunk recovers by itself | PARTIAL | error page or DOM-only state, no automatic retry (R11) |
| 48 | Network | Save-Data | PARTIAL | emulated only (R17) |
| 49 | Composition | Text and object interleave in both directions; alignment kept | PASS | HYBRID-COMPOSITION-AND-VISUAL-FALLBACK-REGRESSION.md |
| 50 | Composition | No white or unreadable fallback | PASS | same; journey step 19 |
| 51 | Integration | 24-step journey, ordinary network | PASS | FULL-CROSS-SYSTEM-INTEGRATION-VERIFICATION.md |
| 52 | Integration | The same journey on a constrained network | PASS | same; emulated |
| 53 | Soak | 60 minutes on the real GPU | PASS | LONG-SESSION-CPU-GPU-RESOURCE-SOAK.md |
| 54 | Soak | 30 minutes with the software renderer | PASS | same |
| 55 | Soak | Growth investigated and explained | PASS | same §4 |
| 56 | Soak | GPU memory used by this page alone | NOT VERIFIED | browsers do not report it; process and whole-card values recorded (R12) |
| 57 | Stress | All 11 workloads at their target counts | PASS | RESOURCE-STRESS-AND-DISPOSAL-REPORT.md |
| 58 | Stress | Accounting closes; no double disposal or negative count | PASS | same §3 |
| 59 | Hardware | GLB, KTX2, HDR, quality, holds, composition, recovery, idle | PASS | HARDWARE-GPU-VERIFICATION.md; 6 of 6 |
| 60 | Hardware | A second, weaker or integrated GPU | NOT VERIFIED | none available |
| 61 | Browsers | Chromium, full suite | PASS | AUTOMATED-REGRESSION-AND-STABILITY-REPORT.md |
| 62 | Browsers | Chrome on the real GPU | PASS | hardware tests and soak |
| 63 | Browsers | Edge, desktop suites | PASS | 111 passed, 3 intentional skips |
| 64 | Browsers | Firefox | PARTIAL | 18 checks in the installed browser, not the full suite |
| 65 | Browsers | Playwright WebKit | NOT VERIFIED | download needs permission (R14) |
| 66 | Browsers | Safari on macOS, iPhone or iPad | NOT VERIFIED | no device (R14) |
| 67 | Devices | Physical Android phone | NOT VERIFIED | none connected (R15) |
| 68 | Devices | Physical iPhone: touch, safe areas, toolbar, keyboard | NOT VERIFIED | none available (R15) |
| 69 | Responsive | 12 widths at 100 % and 200 % text without overflow | PASS | RESPONSIVE-AND-ACCESSIBILITY-AUDIT.md |
| 70 | Responsive | Landscape phones, 844 × 390 and 667 × 375 px | PASS | same; emulated |
| 71 | Accessibility | axe on public routes and states | PASS | same; no violations |
| 72 | Accessibility | axe on the laboratories | PARTIAL | 3 contrast findings in dimmed diagnostic texts |
| 73 | Accessibility | Keyboard, focus, dialogs, reduced motion, hold alternatives | PASS | same |
| 74 | Accessibility | Text contrast over images and gradients | PARTIAL | axe marks these "needs review"; a person must decide |
| 75 | Accessibility | Screen readers | NOT VERIFIED | no session with a person (R16) |
| 76 | Performance | Lighthouse, 6 routes, 2 profiles, 3 runs | PASS | LIGHTHOUSE-AND-WEB-VITALS-REPORT.md; 36 valid runs |
| 77 | Performance | Lab LCP at most 2.5 s and CLS at most 0.1 | PASS | same; worst LCP 2.19 s, CLS 0 |
| 78 | Performance | Separate timing profile of the laboratories | NOT VERIFIED | not measured (R33) |
| 79 | Bundle | Baseline kept at 93.56 kB; change inside the 5 % limit | PASS | BUNDLE-AND-LAZY-LOADING-REGRESSION.md; 93.72 kB |
| 80 | Bundle | Diagnostics and engine absent from the first visit | PASS | same §2 |
| 81 | Public site | Routes, content, menu, showreel, contact form unchanged | PASS | `home`, `routing`, `shell`, `contact` specs |
| 82 | Public site | Contact form tests use intercepted answers only | PASS | frontend mocked contract tests, not live backend verification |
| 83 | Hygiene | No new dependency; 0 known vulnerabilities | PASS | CLEAN-INSTALL-AND-REPRODUCIBILITY.md |
| 84 | Hygiene | No secret, local path or diagnostic global in production files | PASS | BUNDLE-AND-LAZY-LOADING-REGRESSION.md §2 |
| 85 | Protection | `old-zeroto` and its workspace identical | PASS | LEGACY-BACKEND-AND-DEPLOYMENT-PROTECTION.md |
| 86 | Protection | `Server/` identical and never started | PASS | same |
| 87 | Protection | No push, branch, worktree, deployment or Vercel operation | PASS | same |
| 88 | Documentation | 34 reports, none empty | PASS | this folder |
| 89 | Documentation | Evidence inventory and labelled evidence | PASS | VISUAL-AND-RUNTIME-EVIDENCE.md |
| 90 | Documentation | Integrated recording | PASS | two videos in the external checkpoint |
| 91 | Documentation | Consolidated risk register | PASS | CONSOLIDATED-FOUNDATION-RISK-REGISTER.md |
| 92 | Handoff | Astra and Claude handoff, asset contract, silhouette brief, Phase 03 proposal | PASS | four documents; documentation only |

## Totals (counted from the rows)

| Status | Count |
|---|---:|
| PASS | 75 |
| PARTIAL | 7 |
| FAIL | 0 |
| NOT VERIFIED | 10 |
| **Total** | **92** |

Recount: `awk -F'|' '$2 ~ /^ *[0-9]+ *$/ {gsub(/^ +| +$/,"",$5); n[$5]++; t++} END {for (k in n) print k, n[k]; print "TOTAL", t}' PHASE-02.6-ACCEPTANCE-CHECKLIST.md`

## Deferred to later phases (not counted above)

Complex geometry silhouette, ETC1S, Draco, Meshopt, skinned models, final typography, contrast over final scenes and final cinematic performance (Phase 03 and later); real-visitor Web Vitals (after a release); live contact backend (Phase 09); hosting rewrite and cache headers (authorized deployment work). See R19 to R26.

## Totals of earlier phases (unchanged records)

| Phase | PASS | PARTIAL | FAIL | NOT VERIFIED | Total |
|---|---:|---:|---:|---:|---:|
| 02.0 | 31 | 1 | 0 | 1 | 33 |
| 02.1 | 42 | 2 | 0 | 5 | 49 |
| 02.2 | 103 | 1 | 0 | 6 | 110 |
| 02.3 | 119 | 1 | 0 | 8 | 128 |
| 02.4 | 98 | 2 | 0 | 6 | 106 |
| 02.4A | 39 | 1 | 0 | 1 | 41 |
| 02.5 | 84 | 4 | 0 | 7 | 95 |

Later verification of their open items is recorded in this folder; the earlier checklists were not edited.
