# Phase 02.6 — Quality Changes During Active Scene Transitions (Gate C)

**Result: PASS after one correction.** Suite: `client/tests/e2e/assets/transition-quality.spec.js` (12 tests covering the 15 scenarios, most in both directions).

## 1. Defect

| | |
|---|---|
| Symptom | a quality change while the destination was loading was ignored; the scene appeared with the old variant and kept it |
| Cause | scenes subscribed to the quality controller only after their required assets had loaded |
| Correction | `bindSlotToQuality` subscribes before the first load, and `VariantSlot.settled()` makes preparation wait for the latest requested tier |
| Proof | before: 3 failed, 9 passed (1 real defect and 2 over-strict ledger assertions); after: all pass, also when repeated |

## 2. Scenarios

| # | Tier changes | Verified |
|---|---|---|
| 1, 2 | while the destination loads, source still visible | latest tier committed |
| 3 | during transition-out | both directions |
| 4, 5 | immediately before and after the commit | both directions |
| 6 | during transition-in | both directions |
| 7 | several times in one transition | only the last tier remains |
| 8, 9, 10 | with rapid navigation, cancellation and Back | the cancelled scene never activates |
| 11 | with a context loss during preparation | prepared again once after restoration |
| 12, 13 | to Lite, and to Lite and back | poster, then model |
| 14 | when the new variant fails to load | previous variant stays; a later tier recovers |
| 15 | with reduced motion | consistent after the instant transition |

Each scenario also checks the renderer identity, the authoritative transition progress, and that no lease of a cancelled scene remains.

## 3. Limits

- `qualityTier` in the preparation context is the tier at the start. Code that must follow changes uses `bindSlotToQuality`.
- Assets outside a slot keep their preparation tier.
- If a required variant fails during the first preparation, the director reports `failed` and the DOM content stays. There is no automatic retry.
