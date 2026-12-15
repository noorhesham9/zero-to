# Phase 02.6 — Full Cross-System Integration

**Result: PASS.** One browser session runs all 24 required steps with the real modules: `client/tests/e2e/assets/journey.spec.js`. Data: `evidence/02.6-journey-normal.json` and `evidence/02.6-journey-constrained.json`.

| Steps | What happens | Checked |
|---|---|---|
| 1–2 | readable page, then real asset preparation | 4 of 6 assets ready without a renderer, 6 of 6 with one |
| 3–5 | 3D scene, synchronized motion, High → Ultra during motion | progress never went back |
| 6–7 | Hold to Create | stays completed after release |
| 8–11 | transition, tier change while loading, reversal, new destination | only the latest destination and tier remain |
| 12–14 | Hold to Decode with a tier change while revealed | restores on release |
| 15–16 | Hold to Transform, twice | restores; can be pressed again |
| 17 | Hybrid Composition forward and back | alignment kept |
| 18–20 | real context loss, readable fallback, restoration | same canvas and renderer |
| 21–22 | route without 3D | 0 leases, timelines, hold clocks and slots |
| 23 | return | assets reused, 0 new downloads |
| 24 | idle | no frame rendered in 1.5 s |

| Condition | Result |
|---|---|
| Ordinary network | PASS |
| Constrained network (emulated 400 KB/s, 80 ms) | PASS |
| Renderer identity | 1 / 1 / 1 at each step that has a renderer |
| Disposal errors | 0 |

Two video recordings of this journey are kept outside the repository (VISUAL-AND-RUNTIME-EVIDENCE.md).
