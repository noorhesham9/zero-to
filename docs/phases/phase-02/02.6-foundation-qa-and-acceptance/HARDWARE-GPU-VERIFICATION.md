# Phase 02.6 — Hardware GPU Verification

**Result: PASS (6 of 6 smoke tests).** Final run after the last product correction.

## 1. Environment

| Item | Value |
|---|---|
| GPU, driver | NVIDIA GeForce GTX 1650 SUPER, 32.0.16.1088 |
| Browser | installed Chrome 159.0.8154.58, temporary profile, no unsafe GPU flag |
| Backend | ANGLE, Direct3D 11, WebGL 2 |
| Display | about 75 Hz (measured 13.3 ms) |

The user-agent text in one evidence file says "Chrome/160". That is a preset of the test tool; the browser version above is read from the browser itself.

## 2. Results

| Check | Result |
|---|---|
| Continuous scene | median 13.3 ms, p95 13.4 ms, maximum 13.5 ms (150 samples) |
| GLB, glTF, KTX2, HDR | rendered; KTX2 transcoded to BC7 with correct pixels |
| Automatic downgrade and recovery without synthetic samples | PASS (Gate A) |
| A tier the GPU cannot hold | tried, rolled back, locked |
| Demand motion | 240 of 240 display frames rendered |
| Slow load in demand motion | detected; High → Balanced |
| Holds under quality changes, Hybrid Composition | PASS |
| Context loss and restoration | readable fallback, then the same canvas and renderer |
| Idle | 0 frames in 1 s |

## 3. Not covered

- Other GPUs, integrated graphics and phones.
- GPU time per frame: only frame intervals and CPU submission time are measured.
- A hidden tab: the test tool keeps the tab "visible", so visibility handling was verified with synthetic events here and with one unmodified-Chrome check in Phase 02.4.
