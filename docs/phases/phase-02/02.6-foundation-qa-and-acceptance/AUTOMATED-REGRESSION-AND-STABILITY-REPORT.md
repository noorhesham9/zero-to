# Phase 02.6 — Automated Regression and Stability

**Result: PASS for the full regression; the ten-fold critical suites had one isolated failure (section 6).** All counts are first attempts: automatic retries are switched off (`retries: 0`).

## 1. Final runs

| Run | Passed | Failed | Skipped | Duration |
|---|---:|---:|---:|---|
| Lint, typecheck, unit tests | 327 | 0 | 0 | — |
| Full browser suite, run 1 | 236 | 0 | 15 | 6.3 min |
| Full browser suite, run 2 | 236 | 0 | 15 | 6.1 min |
| Full browser suite, run 3 | 236 | 0 | 15 | 6.1 min |
| Critical suites, each test 10 times | 709 | 1 | 0 | 33.1 min |
| Edge on the real GPU, desktop suites | 111 | 0 | 3 | 1.6 min |
| Expanded stress matrix | 2 | 0 | 0 | 7.6 min |
| Integrated journey with video | 2 | 0 | 0 | 1.1 min |
| Hardware tests (Chrome, GTX 1650 SUPER) | 6 | 0 | 0 | 3.5 min |
| Firefox script | 18 | 0 | 0 | — |

Retry-recovered tests: 0. Intermittent failures in the final runs: 2 tests, one occurrence each, described in section 6. The browser suite runs with its normal 4 parallel workers.

**Critical suites:** holds, sampling, mobile motion, motion stress, transitions, quality during transitions, quality hardening, quality, loading and context recovery.

## 2. What was frozen when

| Item | Last change | Runs after it |
|---|---|---|
| Product source (`client/src`) | correction C13 | every run in section 1, both soaks, Lighthouse, axe and the bundle check |
| Two test files (T19, T20) | after the first Edge run | unit tests, full suite × 3, critical suites, Edge |

The stress, recording, hardware, Firefox, Lighthouse, axe, bundle and soak results come from the run before T19 and T20. Those two changes affect only the network guard for the page icon and one wait in the hold test. The product source was identical (same SHA-256 of the complete source difference). In that earlier run, the full suite also passed three times (236 each) and the critical suites passed 710 of 710.

## 3. Coverage compared with the start

| | Start | Now |
|---|---:|---:|
| Unit tests | 277 | 327 |
| Passing browser tests | 209 | 236 |
| Intentional skips | 15 | 15 |

No test was removed. New suites: motion sampling, quality hardening, quality during transitions, integrated journey, hardware quality. Changed tests and their reasons: CORRECTIVE-CHANGES-AND-DECISION-LOG.md section 2.

## 4. Skips

| Tests | Project | Reason |
|---:|---|---|
| 3 | desktop | the mobile menu does not exist at desktop width |
| 1 | mobile | inline navigation is shown only from 768 px |
| 9 | mobile | the layout test sets its own sizes and runs once, in the desktop project |
| 1 | mobile | sticky campaign stacking exists only on desktop |
| 1 | mobile | the 200 % text test sets its own sizes and runs once |

## 5. Failures before the final runs

Every earlier failure is listed with its cause in CORRECTIVE-CHANGES-AND-DECISION-LOG.md section 5. They led to four product corrections (C9, C11, C12 and, through the soak, C13) and to test corrections. None was closed by a retry, a longer timeout alone, a removed assertion or a new skip.

Observed with 6 parallel workers instead of 4: 2 of 50 repetitions of a loading test missed a 5 s limit while six browsers started at once. This was not seen with the normal 4 workers and is recorded as a limit of the test machine.

## 6. Two intermittent failures in the critical suites

The critical suites were started twice with the same product source and the same test files. The first start was interrupted from outside (its process was closed by accident) after 526 of 710 tests; the second start ran to the end. Neither run was repeated to obtain a better result.

| Run | Passed | Failed | Failed test |
|---|---:|---:|---|
| First start, interrupted | 525 | 1 | `sampling.spec.js`, reduced motion: no sustained stream |
| Second start, complete | 709 | 1 | `assets/quality.spec.js`, hysteresis and cautious recovery |

In the other run, the first test passed all 10 repetitions and the second passed the 3 it had completed. Both assertions are unchanged.

**Cautious recovery (test timing; the product was correct).** The test requires at least 16,000 ms before quality rises again and measured 15,743 ms. The controller's own record in the saved trace shows the fall to Lite at 9,672.5 ms and the rise to Balanced at 27,966.8 ms: 18,294 ms. The test adds a nominal 5,000 ms for a step that took longer, and does not count the time between its two steps. It should read the controller's record instead.

**Reduced motion (minor product or test limit; cause probable, not proven).** Two separate jumps rendered three frames instead of two, and one frame was counted as part of a running animation. No frame-time sample was accepted (0 before, 0 after), rendering stopped again, and quality was not affected. The probable cause: the stream detector accepts updates on consecutive ticks of the GSAP clock, and separate updates can fall on such ticks. The effect seen is one extra frame.

Both are recorded as R34. They were not corrected, because the owner closed the test scope and neither is a critical product defect. A correction would also require new final runs.

## 7. Reproduce

```powershell
npm run check --prefix client
```

```powershell
npm run test:e2e --prefix client
```
