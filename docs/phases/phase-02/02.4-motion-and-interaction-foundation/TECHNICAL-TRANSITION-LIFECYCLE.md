# Phase 02.4 — Technical Transition Lifecycle

**TECHNICAL — not one of the eight cinematic transition families (Phase 05).**

## 1. Contract (Scene Director, `SceneDirector.ts`)

```ts
interface TransitionContext { phase: "out" | "in"; fromId: SceneId | null; toId: SceneId; token: number; signal: AbortSignal }
interface SceneTransitionDriver { run(context: TransitionContext): Promise<void> }
director.setTransitionDriver(driver | null)
snapshot.transition: { phase, fromId, toId, token } | null   // status "transitioning" during "out"
```

Sequence for a request when a scene is active and a driver is installed:

1. load → prepare the destination (the source stays active and visible; nothing is replaced yet).
2. **out** phase: `driver.run({ phase: "out", token, signal })`. It runs while the source is still active, so it never touches disposed resources.
3. currency check: if the request was superseded, aborted by context loss or shut down, the out phase's signal is aborted, the prepared destination is discarded and disposed, and nothing commits (`transition-cancel`).
4. enter → **commit** (previous scene retired and disposed after the view commits).
5. **in** phase with its own AbortController; aborted by the next request, `request(null)`, suspension or shutdown.

A driver error that is not a cancellation is logged and the director falls back to a cut (commit without the visual). The first scene of a page has no source, so no transition runs.

## 2. Diagnostic driver (`transitionDriver.ts`)

One progress for the whole transition: out 0 → 0.5, in 0.5 → 1, each phase from the **current** value (no snapping when interrupted), 0.45 s per phase (0 s with reduced motion), events `transition-started`, `transition-committed` (at the in phase, i.e. after the commit), `transition-cancelled`. Consumer: a full-viewport DOM veil (`pointer-events: none`, `aria-hidden`), opacity = 1 − |2p − 1|. Owner: `lab:transition` MotionScope; completed phases release their timelines.

## 3. Verification

| Case | Result |
|---|---|
| out → commit → in | director `transitioning` (out) → active destination → `transition` null; veil peaks above 0.3 and returns to 0 |
| newer navigation cancels | B gated in preparation, then C, then A: C's out phase aborted, A committed, B's late result `discard-late`, B never active, `transition-cancelled` emitted |
| latest request wins | as above; unit: B → C, B's signal aborted, C committed |
| failed destination | C's preparation rejected: director `failed`, no transition started, DOM fine; next navigation works |
| context loss during the out phase | triggered at the exact frame the out phase runs: director `suspended`, `transition` null; after restoration the latest scene is active |
| driver error | unit: falls back to a cut, scene committed |
| 30 replacements with transitions | renderer #1/#1/#1, `rendererCreations` 1, no active timelines, owned timelines back to the reference, scene resources 4 (= Phase 02.3 reference) |

Two worlds are never fully active at once: the destination is prepared but rendered only after the commit.
