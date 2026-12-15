# Phase 02.6 — Resource Stress and Disposal

**Result: PASS.** `ZT_STRESS=full`, `client/tests/e2e/assets/stress.spec.js`, Chromium with the software renderer. Data: `evidence/stress-assets.json`, `evidence/stress-holds-composition.json`.

## 1. Operations

| Scenario | Target | Done |
|---|---:|---:|
| Scene replacements | 100 | 100 |
| Quality changes | 100 | 100 |
| Asset acquire and release | 200 | 200 |
| Shared-consumer cancellations | 50 | 50 |
| Superseded variant preparations | 50 | 50 |
| Cache eviction and reload | 50 | 50 |
| Create / Decode / Transform | 30 each | 30 / 30 / 30 |
| Hybrid Composition tier changes | 50 | 50 |
| Route interruptions | 30 | 30 |

## 2. Equivalent reference state before and after

| Measure | Assets scene | Integrated scene |
|---|---|---|
| Canvas / renderer / context | 1 / 1 / 1 → same | 1 / 1 / 1 → same |
| Geometries, textures | 10, 3 → 10, 3 | 8, 2 → 8, 2 |
| Shader programs | 6 → 6 | 3 → 3 |
| Live ledger items | 14 → 14 | 7 → 7 |
| Cache entries, leases | 3, 3 → 3, 3 | 2, 2 → 2, 2 |
| Model instances | 2 → 2 | 1 → 1 |
| Quality listeners | 5 → 5 | 5 → 5 |
| Timelines, ScrollTriggers | 0, 0 → 0, 0 | 0, 1 → 0, 1 |
| Requests running or waiting | 0 → 0 | 0 → 0 |

## 3. Accounting

- Assets: 205 created = 102 disposed + 100 cancelled + 3 live.
- Integrated: 16 created = 9 disposed + 5 cancelled + 2 live.
- `repeatedDisposals` 2 equals the 2 late discards: a cancelled request closes its scope twice, and the second call does nothing.
- No negative reference count, no eviction of an asset in use, no disposal error, no wrong scene activation.

After all asset scenes are closed, three.js still reports 7 geometries, 1 texture and 2 programs. They belong to the PMREM generator, which prepares HDR lighting and is kept for the renderer's lifetime. Checked directly: the numbers are 0 when no HDR asset was ever used, and stay at 7, 1 and 2 after 1, 2, 3 and 4 HDR uses (`evidence/leftover-geometries.txt`).
