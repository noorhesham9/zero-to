# Phase 02.6 — Automatic Quality Upgrade and Refresh Rate (Gate A)

**Result: PASS on the reference hardware. Displays below 55 Hz stay at Balanced by policy.**

## 1. Root cause

The old rule upgraded only when the 90th percentile frame time was below 60 % of the target budget: 10.9 ms for High and Ultra (budget 18.18 ms). With vertical sync, a frame interval cannot be shorter than the refresh interval: 16.7 ms at 60 Hz and 13.3 ms at 75 Hz. The condition could therefore never be met on an ordinary display, whatever the spare capacity. After one downgrade, automatic quality could not recover.

## 2. Corrected policy

| Rule | Value |
|---|---|
| Refresh estimate | a bounded `requestAnimationFrame` probe before loading, then the fastest stable cadence observed; it can only be lowered afterwards |
| Upgrade, absolute rule (kept) | p90 < 0.6 × target budget |
| Upgrade, refresh-aware rule (new) | refresh ≤ target budget **and** p90 ≤ 1.2 × refresh **and** CPU submission p90 ≤ 0.5 × refresh |
| Sustained for | 8 s, doubled after a failed trial |
| Trial | every automatic upgrade is provisional for 6 s; more than 1 s over budget rolls it back at once, ignoring the cooldown |
| Oscillation | a rollback counts as a downgrade; two of them lock the tier |
| Manual preference or cap | cancels a trial |
| Downgrade | p90 above the tier budget × 1.15 for 2 s (not relaxed) |

An attempted relaxation of the downgrade rule by the refresh estimate was **removed**: under load the cadence is over-estimated, and real slowness would have been hidden.

## 3. Evidence on real hardware (no synthetic samples)

NVIDIA GTX 1650 SUPER, Chrome 159, ANGLE / D3D11, 75 Hz, probe 13.3 ms.

| Scenario | Result |
|---|---|
| Heavy load, then removed | High → Balanced (p90 26.9 ms) → High (confirmed after 6081 ms) → Ultra (confirmed after 6081 ms) |
| Load that High can carry and Ultra cannot (13.5 / 25.9 ms) | Ultra trial rolled back twice (26.6 and 26.7 ms), tier locked, no further change in the next 25 s |

Source: `evidence/02.6-hardware-quality-*.json`. Refresh rates of 60, 90, 120 and 144 Hz and slow displays are covered by **synthetic** unit tests (`quality-refresh-and-demand.test.ts`), because the global display setting was not changed.

## 4. Limits

- Displays slower than 55 Hz cannot prove a 55 FPS tier, so automatic quality settles at Balanced. A manual choice remains available.
- The estimate does not rise again if the window moves to a slower display; the effect is a conservative tier.
- CPU submission time is not GPU time. A GPU-bound overload is detected by the trial and its rollback.
