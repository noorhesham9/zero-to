# Phase 02.5 — Resource Stress and Disposal Report

**TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.** Diagnostic fixtures only.

Suite: `tests/e2e/assets/stress.spec.js` (project `assets-desktop`, headless Chromium, SwiftShader, 1280×720). Raw results: `evidence/stress-assets.json`, `evidence/stress-holds-composition.json`. Hardware repeat: `evidence/hardware-assets.json` (step "repeated quality changes").

## 1. Method

1. **Warm-up pass.** Every operation below runs once before the reference is taken, so caches that are legitimately created on first use (shader programs, the KTX2 transcoder worker pool, PMREM, the retained small fixtures) exist in both measurements.
2. **Equivalent reference state.** `measure()` cycles the tier Lite → Balanced, releases every test lease, evicts unused entries and waits for the queue to settle. The Lite → Balanced cycle normalizes three.js's per-material program cache (a material compiled with and without the environment map has two programs; see §4).
3. **Workload**, then the same `measure()`.
4. **Comparison** (`expectSameState`): renderer / canvas / context identity, ledger live count, repeated disposals, cache entries, leases, live model instances, queue empty, `renderer.info.memory` (geometries, textures), shader-program count (with keys), quality listeners, active GSAP timelines, ScrollTriggers, and for the integrated scene the hold progress listeners. Any difference fails the test and prints both states.

## 2. Workloads executed

| Workload | Count | Result |
|---|---:|---|
| Scene replacements through real route navigation (assets scene ↔ integrated asset-composition scene, 15 round trips), each waiting for the loaded model | 30 | all activated with their model; identity unchanged |
| Quality-tier changes, each waiting for the variant commit and a single marker lease | 40 | identity unchanged; one lease after every swap |
| Asset acquire / release cycles across WebP, PNG poster, PNG pattern, external-dependency glTF, HDR | 50 | refs return to 0; retained entries follow policy |
| Shared-consumer cancellation cycles (two consumers on one in-flight 114 KB transfer at 8 KB/s; the first leaves, the transfer survives with refs 1; the second leaves, the transfer is aborted and the entry removed) | 20 | **20 cancelled transfers**, 0 entries left |
| Cancelled variant preparations (Ultra requested, superseded by Balanced before it arrives) | 20 | **20 superseded, 0 swaps** (no obsolete variant shown), at most 2 variants coexisting (current + pending) |
| Cache eviction / reload cycles (poster) | 20 | **20 real requests** (eviction really removes the entry) |
| Hold cycles per mode with two quality changes each (integrated scene, `holdMs=1200`) | 10 × 3 | **10 completions per mode**; Create persisted until reset, Decode / Transform restored on release |
| Hybrid Composition quality changes (mode `dom-only` exactly at Lite, `hybrid` otherwise) | 20 | aligned at every masked tier; readable DOM at Lite |

## 3. Measurements (final evidence run)

### Assets scene (Balanced)

| Measure | Warmed reference | After stress |
|---|---:|---:|
| Canvas / renderer / context id | 1 / 1 / 1 | 1 / 1 / 1 |
| `renderer.info.memory` geometries / textures | 10 / 3 | 10 / 3 |
| Shader programs | 6 | 6 (identical keys) |
| Resource-ledger live entries | 14 | 14 |
| Repeated disposals | 0 | 0 |
| Asset cache entries / leases | 3 / 3 | 3 / 3 |
| Live model instances | 2 | 2 |
| Queue running / waiting | 0 / 0 | 0 / 0 |
| Renderer-bound services | ktx2, pmrem | ktx2, pmrem |
| Quality listeners | 5 | 5 |
| Active GSAP timelines / ScrollTriggers | 0 / 0 | 0 / 0 |

Asset counters across the workload: requests 17 → 295, deduplicated +20, cache hits 9 → 190, cancelled transfers +40 (20 shared-consumer + 20 superseded variants), evictions 4 → 31, failures 0, orphaned 0, late results disposed 0. Entries created 85, disposed 42 (includes evictions), removed by cancellation 40, live 3: **85 = 42 + 40 + 3**, so every entry is accounted for.

### Integrated scene (Balanced)

| Measure | Warmed reference | After stress |
|---|---:|---:|
| Identity | 1 / 1 / 1 | 1 / 1 / 1 |
| Geometries / textures | 8 / 2 | 8 / 2 |
| Shader programs | 3 | 3 |
| Ledger live | 7 | 7 |
| Cache entries / leases | 2 / 2 | 2 / 2 |
| Quality listeners | 5 | 5 |
| Active timelines / ScrollTriggers | 0 / 1 | 0 / 1 (the lab's own trigger) |
| Hold progress listeners create / decode / transform | 2 / 2 / 2 | 2 / 2 / 2 |

### Hardware GPU (GTX 1650 SUPER)

Repeated tier changes: geometries 8 → 8, textures 2 → 2, programs 3 → 3, ledger 7 → 7, entries 2 → 2, leases 2 → 2.

## 4. Intentionally retained resources

- **Shader programs.** three.js caches one program per material variant (for example the marker with and without the HDR environment). After the first Lite → Balanced cycle both exist and are reused; the count is bounded by the number of variants, not by the number of operations. The reference states are taken after the same cycle so the comparison is equal.
- **Renderer-bound services.** The KTX2 transcoder worker pool (limit 2) and the PMREM generator live as long as the renderer; they are disposed on renderer shutdown (`detachRenderer`) and rebuilt after context restoration.
- **Unused cache entries.** Small "retain" entries stay cached up to the budget (24 unused entries / 96 MiB estimated) and are evicted least-recently-used beyond it, or on explicit eviction. Entries with leases are never evicted (CACHE-REFERENCE-COUNTING-AND-EVICTION.md).

## 5. Disposal checks

- Repeated disposals: 0 in every measurement (the ledger counts any second disposal of a resource).
- Late results disposed: 0 in this run (no late result arrived after cancellation, because transfers were aborted); the late-result path is covered by unit tests with controlled promises.
- Model instances: per-instance clones are created and disposed with their lease; source geometry and textures are shared and disposed only when the cache entry is removed.

## 6. Limitations

- Counts, not bytes: physical GPU memory was not measured. The manager's `bytesEstimate` values are declared or computed estimates.
- One page session per test (minutes, not hours). Long-session behaviour is not verified.
- Fixtures are small; production assets may expose limits (worker memory, decode time) not visible here.
