# Phase 02.6 — Delivery Report

**Recommendation: B — FOUNDATION READY WITH DOCUMENTED CONDITIONS.** Only the owner can accept the Foundation. Phase 03 has not started and is not authorized.

## 1. Outcome

The phase tested the whole technical Foundation together for the first time and corrected every product defect it found. No critical defect is known to be open.

| Question | Answer |
|---|---|
| Does automatic quality recover on ordinary displays? | yes; shown on a real GPU from Balanced to Ultra |
| Is demand-rendered motion measured? | yes; 240 of 240 display frames on hardware |
| Are quality changes safe during transitions? | yes; 15 scenarios |
| Is the context-restoration warning explained? | yes; it was a real ownership defect and is corrected |
| Why were the hold tests unstable? | test timing, not the product; corrected |
| Do all systems work together? | yes; one 24-step journey, on an ordinary and on a constrained network |
| Is it stable over a long session? | yes; 60 minutes on a real GPU with constant resources, and level memory (136 → 139 MB) in 30 minutes without test recording |

## 2. Product corrections

Thirteen, C1 to C13, each with a regression test: CORRECTIVE-CHANGES-AND-DECISION-LOG.md. The most important ones:

| # | Before | Now |
|---|---|---|
| C1 | quality could only go down on 60 and 75 Hz displays | recovers, as a trial with automatic rollback |
| C4 | demand-driven motion was rendered at half the display rate | every display frame |
| C6 | cached assets touched a dead graphics context | released correctly at the loss |
| C9 | at about 1 fps automatic quality never reacted | falls to Lite within about 10 s |
| C10 | an asset that never answers blocked its scene for ever | bounded waiting, then the fallback |
| C12, C13 | two small memory leaks in long sessions | closed |

## 3. Verification

| Area | Result |
|---|---|
| Unit tests | 327 of 327 |
| Full browser suite, 3 runs | 236 passed and 15 intentional skips each; 0 failed |
| Critical suites × 10 | 709 passed, 1 failed (test timing; R34) |
| Hardware, Edge, Firefox | 6 of 6; 111 of 111; 18 of 18 |
| Soaks | 60 min hardware, 30 min software, 30 min hardware without recording |
| Initial bundle | 93.72 kB (+0.17 %); the baseline stays 93.56 kB |
| Lighthouse (local) | performance 99–100, accessibility 100 |
| Checklist | 92 items: 75 PASS, 7 PARTIAL, 0 FAIL, 10 NOT VERIFIED |

## 4. Conditions

1. Safari, iPhone, iPad and WebKit are not tested.
2. No physical Android phone was tested.
3. No screen-reader session took place.
4. Quality thresholds are provisional until real scenes exist.
5. A page or engine file that fails to download is not retried automatically; the page stays readable.
6. Only one real graphics card and one refresh rate (75 Hz) were available.
7. The laboratories have no separate timing profile.
8. Two tests can fail rarely. One measures its own waiting time too short; the other saw one extra frame with reduced motion (R34).

Details and next steps: CONSOLIDATED-FOUNDATION-RISK-REGISTER.md.

## 5. Not done, by instruction

No push, deployment, Vercel operation, backend change, change to `old-zeroto`, new branch, new dependency or creative work.

## 6. Next step

The owner decides about the Foundation in PHASE-02-FINAL-FOUNDATION-ACCEPTANCE-REPORT.md. Phase 03 needs a separate authorization.
