# Phase 02.5 — Asset Cancellation and Deduplication

## 1. Model (implemented: `AssetManager.ts`)

- One **entry** per canonical key `id@version#variant`; consumers hold **leases** (handles) with a consumer label.
- **Deduplication:** an `acquire` for a key that is queued, in flight or cached attaches to the existing entry (`refs + 1`). One network request and one decode, whatever the number of consumers.
- **Release** decrements `refs`. At zero:

| Stage at last release | Action |
|---|---|
| queued | task removed from the queue; no request is ever sent (`cancelledQueued`) |
| fetching | transfer aborted (`AbortController`), entry removed (`cancelledTransfers`) |
| decoding / preparing (worker, parse, GPU upload — not interruptible) | entry **orphaned**; if a consumer re-attaches before it settles it continues, otherwise the late result is disposed at once (`lateResultsDisposed`) |
| ready, cache `retain` | kept unused in the LRU cache |
| ready, cache `release` | disposed |

- **Shared consumers:** cancelling one consumer never affects another; the transfer survives while `refs > 0`.
- **Scenes:** leases taken in `prepare` belong to the scene's ResourceScope; the Scene Director disposes that scope on exit, cancellation, failure, late result and context loss, which releases the leases. A cancelled scene preparation therefore cannot activate with its assets, and its assets are released.
- **Variant changes:** a `VariantSlot` holds the current variant and at most one pending variant. A newer tier request supersedes (and releases) the pending one; the latest request wins; the current variant stays displayed until the new one is ready **and** the view has committed it (atomic swap), then the old lease is released.
- **Idempotent release:** releasing a handle twice has no effect (unit).

## 2. Evidence

Unit (`asset-manager.test.ts`): dedup of concurrent requests into one transfer; abort when the only consumer releases during fetching; no transfer when released while queued; shared transfer survives one consumer; late result disposed after an uninterruptible decode; re-attach to an orphaned decode instead of decoding twice; scene leases released with the scope (also when the scope closed first); variant slot keeps the current variant until the new one is ready; latest tier wins during rapid changes and superseded transfers are aborted.

Browser (`loading.spec.js`, throttled to 24 KB/s):
- "deduplication…": two consumers of `/project1.webp` → exactly **one** request, `deduplicated +1`, one entry with `refs 2` and both consumer labels; release to 1 keeps it; release to 0 disposes it (cache `release`); a retained asset re-acquired is a cache hit with no second request — `evidence/07-shared-request-deduplication.jpg`.
- "cancellation…": two consumers of the Ultra marker; after the first releases, the transfer continues (`refs 1`, `fetching`, `loaded` keeps increasing); after the second releases the entry is gone and `cancelledTransfers +1`; a queued fifth request is cancelled before it starts (no request for `marker-poster.png`); nothing is left held or in flight.

Stress (`stress.spec.js`): 20 shared-consumer cancellation cycles (each cycle ends with one cancelled transfer or queued task — total exactly 20) and 20 cancelled variant preparations (Ultra requested then superseded by Balanced while throttled: `superseded +20`, `swaps +0`, the scene shows Balanced throughout). See RESOURCE-STRESS-AND-DISPOSAL-REPORT.md for counters.

Context loss: integration.spec "context loss…" — the queue pauses, a request cancelled during the loss never starts, and the scene's environment is rebuilt after restoration.

## 3. Limitations

- Worker transcodes and `GLTFLoader.parseAsync` cannot be interrupted; their cost is paid even when the result is discarded.
- An aborted `fetch` may already have been answered by the HTTP cache; abort is best effort at the network level.
