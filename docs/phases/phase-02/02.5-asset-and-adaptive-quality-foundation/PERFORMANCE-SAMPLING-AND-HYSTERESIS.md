# Phase 02.5 — Performance Sampling and Hysteresis

## 1. Sampler (implemented: `sampler.ts`)

- Fed by the renderer's frame loop **only in continuous mode**.
- Window: the last **2,000 ms** of frame intervals; a window is emitted every 500 ms.
- **Warm-up:** the first 12 frames after any reset are ignored.
- **Gaps:** an interval longer than 1,000 ms (tab hidden, debugger, long task) is not a sample.
- **Validity:** at least 5 samples **and** the samples cover at least 60 % of the window. (The first design required 40 samples with no gap above 250 ms; it could never judge devices below ~20 fps — exactly the devices that need a downgrade. Found by the real-load browser test and replaced.)
- Statistics: p50, p90, mean; the window records whether it contained synthetic samples.
- Synthetic samples (diagnostics only) are labelled in the window and in every resulting change record; `syntheticOnly` makes the sampler ignore real frames during a synthetic test.

## 2. Controller policy (implemented: `controller.ts`, PROVISIONAL thresholds)

| Rule | Value |
|---|---|
| Downgrade | p90 > budget × **1.15**, sustained **2,000 ms** of valid windows, outside cooldown |
| Lite adaptive | in Lite, render scale is lowered first by 0.15 steps to 0.35 |
| Upgrade | p90 < (budget of the higher tier) × **0.6**, sustained **8,000 ms × 2^(earlier downgrades from that tier)**; in Lite the scale is restored before the tier rises |
| Hysteresis | the down and up thresholds are far apart; one measurement cannot satisfy both |
| Cooldown | **4,000 ms** without any change after a change |
| Oscillation lock | after **2** downgrades from the same tier, automatic upgrades to it are locked for the session |
| Invalid / missing window | restarts both sustain timers |

## 3. Evidence

Unit (`quality-engine.test.ts`): sustained downgrade and cooldown; invalid windows never trigger; hysteresis, cautious recovery and lock; Lite adaptive scale; manual mode ignores measurements; Save-Data and software caps; reduced motion; notifications; sampler warm-up, gaps, p90, and validity of a 3.3 fps device (30 frames of 300 ms → valid, p90 300) versus a burst too short to cover the window (invalid).

Browser:
- **Real frames (not synthetic):** "sustained REAL slow frames downgrade automatically…" — a fragment-heavy diagnostic plane makes SwiftShader frames slow; the controller moves **Balanced → Lite** with cause "sustained frame time p90 …" (no "synthetic"), the pixel ratio becomes 0.5, and no further change occurs during the 4 s cooldown although frames stay slow — `evidence/16a-real-downgrade-to-lite.jpg`, `quality-real-downgrade.json`.
- **Synthetic (labelled):** "hysteresis, cautious recovery and oscillation lock" — 45 ms frames → Lite; 5 s of fast frames → still Lite (recovery needs 16 s after one downgrade); after 18 s → Balanced; slow again → Lite and Balanced locked; 20 s of fast frames → stays Lite. The tier changes are exactly `balanced→lite, lite→balanced, balanced→lite`; the other history entries are Lite render-scale steps; every frame-based cause is labelled synthetic — `evidence/16b-cautious-recovery.jpg`, `quality-hysteresis-synthetic.json`. The synthetic stream follows real time (`fill`) because the controller's timers are real time.
- **Idle demand scene:** the composition scene (demand) is never sampled; no frame-based change in 3 s.

## 4. Limitations

- Thresholds were exercised on SwiftShader (forced slow) and one desktop GPU; real-device calibration is open.
- Frame interval measures the main-thread frame cadence, not GPU time (no timer queries).
