# Phase 02.5 — Cache, Reference Counting and Eviction

## 1. Rules (implemented: `AssetManager.ts`)

- **Reference count** = number of live leases on an entry. Leases come from scenes (ResourceScope, kind `asset-lease`), variant slots and diagnostics.
- **Cache policy** per asset: `retain` (stays after the last release, LRU) or `release` (disposed immediately).
- **Budget:** at most **24 unused entries** and **96 MiB** of estimated unused bytes (`bytesEstimate`: geometry buffers, RGBA8-equivalent or compressed texture bytes, PMREM targets). After every release the least-recently-used **unused** entries are evicted until both limits hold. Budgets are provisional and adjustable (`setBudget`).
- **Active entries are never evicted** (refs > 0), even when the cache is over budget; the snapshot then reports `overBudget`.
- **Explicit eviction:** `evictUnused(id?)` disposes unused entries (all, or one asset's).
- **Disposal** goes through the shared ResourceLedger: each geometry, material, texture and render target of the entry is disposed exactly once; the ledger counts repeated disposals (expected 0).
- Failed assets are never cached.
- `release` cache assets are used for one-off images (`diag/webp-sample`).

## 2. Evidence

Unit: "keeps a released 'retain' asset cached and serves the next request from cache"; "disposes a 'release' asset as soon as its last consumer leaves"; "evicts least-recently-used UNUSED entries within the budget and never evicts active ones".

Browser (`loading.spec.js` "reference counting, bounded cache, LRU eviction and active-resource protection"): four retained assets loaded and released → 4 cached unused entries, 0 leases; budget lowered to 2 entries → the two least recently used are evicted (`evictions 2`; the two most recent, external cube and marker, remain); all four held again and the budget lowered to 1 → all 4 stay (held entries are never evicted, even over budget); on release the cache shrinks to 1; `evictUnused` empties it; the ledger's live GPU objects return exactly to the baseline and repeated disposals stay unchanged — `evidence/09-reference-counting-cache.jpg`, `10-resource-eviction.jpg`, `cache-eviction.json`.

Stress: 20 eviction / reload cycles of the poster image → exactly **20** real requests (each reload after eviction is a new transfer); 50 acquire / release cycles over five assets; the warmed reference state and the after-stress state have identical ledger counts, cache entries, leases and renderer memory (RESOURCE-STRESS-AND-DISPOSAL-REPORT.md).

## 3. Limitations

- Byte budgets use estimates; three.js does not expose real GPU allocation sizes and the browser keeps its own HTTP cache.
- No persistent cache (no Service Worker or IndexedDB, by instruction).
