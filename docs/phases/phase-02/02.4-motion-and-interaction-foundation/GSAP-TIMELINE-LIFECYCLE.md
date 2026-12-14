# Phase 02.4 — GSAP Timeline Lifecycle

GSAP 3.15.1 (installed, Standard License accepted by the owner), official APIs only: `gsap.timeline`, `fromTo`, `gsap.context` (`add`, `revert`, `kill`), `gsap.ticker`, `ScrollTrigger.create`, `Flip`. No custom tweening engine.

## 1. Ownership

Every timeline belongs to a `MotionScope(owner, { root })`:

| Owner kind | Example in this phase | Disposed when |
|---|---|---|
| application | (none needed yet) | page unload |
| scene | `scene:diagnostic/motion` (entry 0.6 s, ambient 3 s) | the director disposes the scene (ResourceScope `onDispose`) |
| transition | `lab:transition` driving `transition#<token>` phases | lab unmount; each phase is aborted by the director's signal |
| interactive control | holds (clock via scheduler, not GSAP) | control unmount |
| local DOM feature | `lab:unified`, `lab:scroll`, `lab:composition`, `lab:ownership` | route exit (component unmount) |

The scope's `gsap.context(…, root)` limits selector text to the owning element and collects everything created inside (tweens, timelines, ScrollTriggers, pin spacers).

## 2. Controls

`drive(progress, options)` returns a `MotionHandle` with `play`, `pause`, `resume`, `reverse`, `seek(p)` (renders that state synchronously), `progress()`, `isActive()`, `kill()` and `done` (resolves `completed`, `reversed` or `killed`). Interrupted motion starts from the current progress (`from` defaults to it), so it never snaps.

## 3. Kill vs revert

| Operation | Timelines | Animated values | ScrollTriggers / pins / inline styles |
|---|---|---|---|
| `kill()` | stopped and released | **kept** where they are | kept |
| `revert()` | stopped | **restored** | removed (gsap.context revert) |
| `dispose()` | stopped | kept | context killed |
| `dispose({ revert: true })` | stopped | restored | removed — used by the scroll lab on route exit |

No global `gsap.globalTimeline.clear()`, `ScrollTrigger.killAll()` or document-wide selector is used.

## 4. Cleanup and late callbacks

- `dispose()` marks the scope dead **before** stopping anything; every callback created through the scope is wrapped by `guard()` and becomes a no-op, so a late `onUpdate`/`onComplete` cannot write into a disposed scene or a new one.
- Property claims of the scope are released with it.
- **Completed timelines are released automatically** unless `retain: true` (needed only when the owner reverses after completion, e.g. the unified lab). Found during testing: without this, a long-lived scope accumulated 59 owned timelines over 30 transitions; after the fix the count returns to the reference (transitions stress test).

## 5. Runtime verification (real GSAP in the browser)

Unified lab: start, pause (value frozen for 300 ms), resume to 1, reverse to 0, seek 0/.25/.5/.75/1 and back (DOM translateX 0/25/50/75/100 %, opacity .35→1, identical forwards and backwards), cancel (value frozen, below 1), completion events; DOM properties and three.js objects (cube position/scale/colour, camera z) both follow, confirmed by framebuffer samples (orange at the progress-0 position, lime at the progress-1 position). Unit tests run GSAP for real in Node (seek determinism, completion/kill outcomes, guards, claims, release on completion).

## 6. Flip

Flip is part of the installed `gsap` package and resolves (`foundation-dependencies.test.ts`, Phase 02.1: "exposes ScrollTrigger and Flip"). In this phase no layout transition uses Flip; a dedicated browser layout-transition check was **not** added (see the acceptance checklist: PARTIAL). Shared-element transitions remain Phase 05.

## 7. Production isolation

No public module imports GSAP; the production build contains no GSAP code (`analyze:bundle`: packages in any chunk are react, react-dom, react-router, scheduler, three, @react-three/fiber, react-reconciler).
