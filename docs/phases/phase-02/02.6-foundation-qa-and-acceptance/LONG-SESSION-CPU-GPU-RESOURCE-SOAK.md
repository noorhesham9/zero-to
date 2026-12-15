# Phase 02.6 — Long-Session CPU, GPU and Resource Soak

**Result: PASS.** Three soaks ran to the end without an error, a replaced renderer or a lost resource. The memory growth seen in two of them came from the test tool's network recording: without it, the page processes stayed level.

Program: `client/tests/e2e/hardware/foundation-soak.mjs`. Data: `evidence/soak-hardware-60min.json`, `evidence/soak-software-30min.json`, `evidence/soak-hardware-30min-no-recording.json`.

## 1. Work done

Each cycle replaces scenes, changes quality, loads, cancels and evicts assets, completes the three holds, runs the composition in both directions, scrolls and changes the route.

| | Hardware | Software renderer | Hardware, no recording |
|---|---:|---:|---:|
| Duration (min) | 60.3 | 30.3 | 30.2 |
| Cycles | 352 | 169 | 176 |
| Scene replacements | 1056 | 507 | 528 |
| Quality changes by preference | 704 | 338 | 352 |
| Automatic quality changes | 1 | 2 | 1 |
| Asset acquire and release | 1408 | 676 | 704 |
| Cancellations | 1408 | 676 | 704 |
| Cache evictions | 352 | 169 | 176 |
| Holds | 1056 | 507 | 528 |
| Composition runs | 704 | 338 | 352 |
| Route changes | 352 | 169 | 176 |
| Context losses, all restored | 3 | 3 | 3 |
| Page errors, `INVALID_OPERATION`, external requests | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 |

Hardware: Chrome on a GTX 1650 SUPER (D3D11). Three losses are the maximum, because the page stays DOM-only after a fourth loss by design.

## 2. Hardware soak, 60 minutes

Baseline: after 8 warm-up cycles (minute 1.4). Peak: highest of the 14 recorded points.

| Measurement | Warmed baseline | Peak | End | After cleanup |
|---|---:|---:|---:|---:|
| JavaScript heap (MB) | 9.73 | 12.42 | 12.42 | 11.61 |
| Page processes (MB) | 136 | 365 | 365 | 361 |
| GPU process (MB) | 223 | 240 | 231 | 188 |
| Browser process (MB) | 43 | 44 | 44 | 44 |
| DOM nodes / listeners | 400 / 213 | 400 / 213 | 400 / 213 | not recorded |
| Geometries / textures / programs | 11 / 3 / 7 | 11 / 3 / 7 | 11 / 3 / 7 | 7 / 1 / 2 |
| Live items in the resource ledger | 14 | 14 | 14 | 0 |
| Cache entries / asset leases | 3 / 3 | 3 / 3 | 3 / 3 | 0 / 0 |
| Timelines / ScrollTriggers | 0 / 0 | 0 / 0 | 0 / 0 | 0 timelines |
| Disposal errors | 0 | 0 | 0 | not recorded |
| Canvas, renderer, context | 1, 1, 1 | 1, 1, 1 | 1, 1, 1 | 1, 1, 1 |
| GPU temperature (°C) | 34 | 34 | 34 | 33 |

- GPU use was 19 to 34 % during the work and 2 % after cleanup. The page processes used 408 s of CPU time and the GPU process 491 s, both at a steady rate.
- After cleanup, no frame was rendered during 5 idle seconds.
- At two points (minutes 20 and 40) the counts are 3 / 2 / 3. They were taken just after a context loss, before HDR lighting was used again.
- The 7 geometries, 1 texture and 2 programs after cleanup belong to the HDR generator, which is kept on purpose: RESOURCE-STRESS-AND-DISPOSAL-REPORT.md section 3.

## 3. Software renderer, 30 minutes

Object counts are the same as above. JavaScript heap: 9.59 → 11.71 → 10.96 MB after cleanup. Page processes: 88 → 194 → 192 MB. GPU process: 131 → 133 MB. Software rendering used about 6,700 s of CPU time in 30 minutes, about 3.7 processor cores: a real GPU is needed for normal use.

## 4. Growth investigated and explained

**Observation.** In the first two soaks, the page processes grew in a straight line, about 4 MB per minute, while every object count stayed constant.

**Product leaks found on the way.** Heap inspection showed that GSAP contexts kept every finished animation (C13). C12 is a second small leak in asset loading. Both are corrected, and both corrections were in place during all three soaks here.

**Remaining cause: the test tool.** Playwright switches on Chrome's network recording, which keeps copies of downloaded files for the tool. The third soak uses the same program, product and GPU, with only that command replaced.

| Page processes (MB) | 1.4 min | 5 min | 10 min | 15 min | 20 min | 25 min | 30 min | After cleanup |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| With recording (60 min soak) | 136 | 151 | 169 | 190 | 209 | 229 | 249 | — |
| Without recording | 136 | 135 | 135 | 135 | 136 | 139 | 139 | 136 |

Without recording, the processes returned to their starting value after cleanup. A visitor's browser has no such recording.

**JavaScript heap.** It grows slowly in both hardware soaks, by the same amount, and flattens: 9.73 MB at the start, 11.96 MB at 30 minutes, 12.42 MB at 60 minutes. This remainder was not traced object by object.

## 5. Limits

- Browsers do not report GPU memory per page. The GPU process and the whole card were recorded instead (R12).
- One GPU, one browser and diagnostic scenes only. Final scenes need their own soak.
- The recording-free soak lasted 30 minutes, not 60.
