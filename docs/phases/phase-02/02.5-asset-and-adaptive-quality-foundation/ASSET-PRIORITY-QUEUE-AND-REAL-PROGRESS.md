# Phase 02.5 — Asset Priority Queue and Real Progress

## 1. Priorities (implemented: `contracts.ts`, `AssetQueue.ts`)

| Priority | Meaning (Master Specification "Loading and performance") | Diagnostic example |
|---|---|---|
| P00 | critical shell | none (the shell is DOM, not assets) |
| P01 | intro / hero engine and minimal 3D | marker model, external cube, KTX2 pattern |
| P02 | next scene near need | — |
| P03 | deeper scene modules and detail content | fallbacks, poster image |
| P04 | optional (high-quality extras) | studio HDR, WebP sample |

**Queue:** bounded concurrency **4**; dispatch by effective priority, FIFO within a priority; **aging**: every dispatch ages waiting tasks and a task gains one priority level per 8 dispatches, so optional work is not starved; `promote(ticket, priority)` raises a waiting task; `pause()` / `resume()` (used during context loss); cancellation of waiting tasks removes them without any transfer.

Unit tests (`asset-registry-and-queue.test.ts`): bounded concurrency and priority order; promotion and cancellation of waiting and running tasks; aging under a self-chaining stream of 20 urgent tasks (the optional task starts before position 15 of 21); pause / resume in priority order.

Browser: "cancellation…" fills the four slots and verifies that a fifth P04 request waits (`queue.running 4`, waiting key listed) and is cancelled without a request (`evidence/08-asset-cancellation-queue.jpg`).

## 2. Truthful progress (implemented: `fetchWithProgress.ts`, `progress.ts`)

Per entry:
- **Transfer bytes** come from the streamed response body (`ReadableStream` reader): `loaded` is the bytes actually received.
- **Total** is known only when the response has a `Content-Length` **and** no `Content-Encoding` (a compressed response's length is not the decoded length). Otherwise `total: null`.
- **Stages** `queued → fetching → decoding → preparing → ready` (or `failed`, `cancelled`). Decoding and GPU preparation have no byte measure, so they are reported as stages, not as percentages.

Group progress (`progress(keys)`):
- **determinate** only when every unfinished item has a known total; `fraction = loaded / total`, capped at **0.999** until every item is ready, and **exactly 1** when all items are ready;
- **indeterminate** (`fraction: null`) as soon as one unfinished item has an unknown size; the UI shows an indeterminate bar with the stage text;
- cache hits count as ready (`fromCache`);
- optional assets never block a required group's readiness;
- percentages are never invented from item counts or timers.

## 3. Browser evidence (CDP network throttling, 24 KB/s)

`loading.spec.js` "real progress…":
- Ultra marker (113,944 B, `Content-Length`): every transferring sample is determinate with `total 113944`; more than 3 samples while throttled; `loaded` strictly non-decreasing with several distinct values; fraction < 1 while transferring; final sample `ready`, fraction 1, loaded 113,944 — `evidence/05-real-determinate-progress.jpg`, `progress-samples.json`.
- Before the response headers arrive the size is unknown: those samples are reported indeterminate (`fraction: null`). Chromium's DevTools throttling can hold headers for several seconds (observed up to ~11 s).
- Mixed batch with the studio HDR, which the preview server sends gzip-encoded (unknown size): the aggregate is indeterminate from the first sample and reaches `ready` with fraction 1 — `evidence/06-indeterminate-unknown-size.jpg`; the lab's progress bar exposes `data-determinate="false"`.

Unit: "reports bytes as determinate only with a declared uncoded size, and never 100 % before ready"; "does not let optional assets block required readiness, and counts cache hits as ready".

## 4. Limitations

- Progress after the transfer (decode, PMREM, GPU upload) is stage-based only.
- Production hosting may compress responses differently; an asset served compressed is reported indeterminate, by design.
