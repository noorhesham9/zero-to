# Phase 02.6 — Asset Management and Resource Ownership Regression

**Result: PASS.** Suites: `client/tests/e2e/assets/`, unit tests `asset-manager`, `asset-registry-and-queue`, `resource-ownership`.

## 1. Coverage

| Area | Evidence | Result |
|---|---|---|
| GLB, glTF with external files, KTX2 (UASTC), HDR with PMREM | rendered on the shared renderer with pixel checks | PASS |
| Shared ownership and deduplication | concurrent consumers share one request and one entry | PASS |
| Cancellation | 50 shared-consumer cancellations: each transfer was aborted only when its last consumer left | PASS |
| Variants | atomic swap; 50 superseded preparations, 0 wrong swaps, at most 2 variants alive at once | PASS |
| Cache | least-recently-used eviction; 50 evictions and 50 reloads; an asset in use is never evicted | PASS |
| Context loss | CPU data kept, GPU side released cleanly (Gate D), environment rebuilt | PASS |

## 2. Network and loading resilience

| Case | Evidence | Result |
|---|---|---|
| Slow network | complete journey at an **emulated** 400 KB/s and 80 ms | PASS |
| Semantic shell first | journey step 1: readable page without a scene | PASS |
| Truthful progress | determinate for known sizes, indeterminate for unknown ones; 4 of 6 ready while two assets still need a renderer | PASS |
| Missing glTF dependency, corrupt GLB, corrupt KTX2, invalid HDR | declared fallback or readable DOM | PASS |
| Optional asset failure | does not block the scene | PASS |
| Obsolete requests | aborted, including during quick route changes | PASS |
| Cache hits | journey step 23: no new download after returning | PASS |
| Quality change during preparation | Gate C | PASS |
| Retries | bounded; no endless loop | PASS |
| Save-Data | caps automatic quality at Lite and defers optional assets (**emulated**) | PASS for emulation; real data saver NOT VERIFIED |
| Required asset that never answers | fails after a bounded wait (section 4) | PASS |

## 3. Accounting after the expanded stress

| Counter | Value |
|---|---|
| Entries created | 205 |
| Disposed, cancelled, still live | 102 + 100 + 3 = 205 |
| Failures, orphans left, disposal errors | 0 |

## 4. Bounded waiting (added in this phase)

| Limit | Default | Counts |
|---|---|---|
| Stall | 20 s | time without a new byte or stage |
| Total per asset | 90 s | everything except the exclusions below |
| Scene preparation | 120 s | module, assets and GPU work together |

Not counted: waiting for a renderer, a paused queue (context loss), and time while the computer sleeps. Waiting in the queue and downloading loader code count only towards the total.

| Rule | Verified by |
|---|---|
| Only the waiting consumer gives up; a shared request continues for the others | unit test; browser test (the second consumer receives the late answer) |
| The transfer is aborted when the last consumer leaves | unit test |
| The declared fallback is used first | unit test |
| A late result is disposed and never activates a scene | unit tests for manager and director |
| Without a fallback the scene reports "failed" and the DOM content stays | browser test |
| A failure is not cached: the next navigation can succeed | unit and browser tests |

The limits are set through `AssetManagerOptions.timeouts`, per lease (`timeout`), and `SceneDirectorOptions.prepareTimeoutMs`.
