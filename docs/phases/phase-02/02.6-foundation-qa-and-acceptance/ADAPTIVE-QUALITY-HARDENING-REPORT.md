# Phase 02.6 — Adaptive Quality Hardening

## 1. Policy in force

| Parameter | Value | Why |
|---|---|---|
| Frame budget | Ultra, High 18.18 ms (55 FPS); Balanced, Lite 33.3 ms (30 FPS) | Specification goals, about 60 and 30–60 FPS |
| Downgrade threshold | p90 > 1.15 × budget for 2 s | hysteresis against short spikes |
| Upgrade | refresh-aware headroom for 8 s, then a 6 s trial | AUTOMATIC-QUALITY-UPGRADE-AND-REFRESH-RATE.md |
| Oscillation lock | two downgrades from a tier | bounded number of changes per session |
| Caps | software renderer → Balanced; Save-Data → Lite | unchanged |
| Reduced motion | does not change the tier | unchanged |

## 2. Corrections beyond Gates A and B

| Finding | Cause | Correction |
|---|---|---|
| On a busy main thread, sustain timers were reset and real slowness was found late | gaps between sample windows were measured at delivery time | gaps are measured in sample time |
| A tier change while a scene was still loading was lost | scenes subscribed to quality after their first load | `bindSlotToQuality` (ACTIVE-SCENE-TRANSITION-QUALITY-VERIFICATION.md) |

## 3. Extremely slow rendering

Earlier, any frame interval above one second was treated as a pause. The slower a device was, the less could be measured, and at about 1 fps automatic quality never reacted (0 accepted samples in 26 s).

Now a **run** of at least 4 consecutive intervals above 250 ms that lasts at least 3 s is measured as slow rendering.

| Situation | Treated as | How it is recognized |
|---|---|---|
| Sustained slow frames, up to 15 s each | slow rendering: the tier is lowered | a run of slow intervals |
| One long stall between healthy frames | interruption | no run |
| System sleep or debugger | interruption | interval above 15 s, or a single interval |
| Sparse updates, idle demand scene | idle | sampler paused after each such frame |
| Hidden tab | not measured | loop stopped, sampler reset |
| Explicit pause, suspended renderer, context loss | not measured | loop stopped, sampler reset |
| Sleeping GSAP clock | idle | one tick step after a pause is no evidence |

Measured with the software renderer: at about 1 fps the tier fell from Balanced to Lite within about 10 s, and the frame rate rose to about 3 fps. Cooldown, oscillation lock, trials, caps and the four tiers are unchanged.

Limit: frames that take longer than 15 s each are not measured.

## 4. Properties verified

- A tier change never recreates the canvas, renderer or context (stress: 100 changes, identity 1 / 1 / 1).
- No change occurs in idle scenes.
- The software renderer never tries a tier above Balanced.
- A manual preference persists, and an invalid stored value is ignored.
- Semantic text, controls and content are identical at every tier.

## 5. Tuning left for real scenes

The thresholds are provisional engineering values tested with diagnostic loads. Real scenes will differ in shader cost, particles and texture memory, so Phase 03.8 must measure them again on the reference GPU and at least one phone.
