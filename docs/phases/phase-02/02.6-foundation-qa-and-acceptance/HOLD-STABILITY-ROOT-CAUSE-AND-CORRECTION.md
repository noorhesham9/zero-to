# Phase 02.6 — Hold Stability: Root Cause and Correction (Gate E)

**Result: the instability came from the tests, not the product. Corrected; PASS.**

## 1. Evidence that separates product from harness

A probe recorded each press, the frames delivered, the progress and the completion.

| Condition | Presses completed within the old fixed wait |
|---|---|
| CPU slowdown 1× to 16× | 60 of 60 at each level |
| GPU contention, 0 heavy pages | 30 of 30 |
| GPU contention, 2 heavy pages | 18 of 30 |
| GPU contention, 4 heavy pages | 21 of 30 |

In every case: 0 presses reached full progress without completing, and 0 completed early. Example: a 414 ms press received no frame in its last 337 ms and ended at progress 0.587, so it correctly did not complete.

## 2. Cause

A hold advances on delivered frames, by at most 100 ms per frame. The old test waited 190 ms of wall time for a 150 ms charge and assumed that enough frames had arrived. That measures the load of the test machine.

The same assumption existed in other forms, which appeared only when the suites were repeated under parallel load: polling for a "charging" or "restoring" state that lasts less than one round trip, and a fixed wait before a release.

## 3. Correction (tests only; no assertion was weakened and no retry was added)

| Change | Where |
|---|---|
| Wait for full visible progress (`holdToFull`), then assert completions exactly | hold, stress, mobile, strict-mode, journey |
| "Never completes early" is asserted separately | hold |
| State at release is recorded inside the page | hold |
| Cancellation matrix uses a 2 s charge instead of 0.4 s | hold |
| A small pointer move follows `releasePointerCapture`, because the browser reports a lost capture before the next pointer event | hold |

## 4. Product property to know

The **nominal** hold duration is 1.6 s. Each delivered frame adds its real duration, but at most 100 ms.

| Frame rate | Real time for a nominal 1.6 s hold |
|---|---|
| 10 fps or faster | 1.6 s |
| 5 fps | about 3.2 s |
| 1 fps | about 16 s |

So only heavily constrained devices need longer. Completion always matches the visible progress, which is why the behaviour was kept, and automatic quality now also reacts on such devices. The real 1.6 s timing is still tested without any override ("real timing" group in `hold.spec.js`), including that a hold never completes early. Phase 12 should confirm the feel on physical phones.

Repetition results: AUTOMATED-REGRESSION-AND-STABILITY-REPORT.md.
