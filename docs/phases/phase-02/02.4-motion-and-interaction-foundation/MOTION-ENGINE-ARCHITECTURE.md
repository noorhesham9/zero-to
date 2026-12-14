# Phase 02.4 — Motion Engine Architecture

## 1. Module structure (new in `client/src`)

```
experience/
  motion/
    progress.ts          ProgressValue: authoritative normalized progress (pure)
    ownership.ts         MotionOwnership: property claims, priorities, preemption (pure)
    events.ts            MotionEvents: typed, bounded motion event stream (pure)
    scheduler.ts         MotionScheduler: one clock multiplexer + render requests (pure; ticker injected)
    gsapRuntime.ts       GSAP wiring: gsap.ticker → scheduler, render bridge (LAZY, imports gsap)
    MotionScope.ts       owned GSAP timelines (gsap.context), kill vs revert, guards (LAZY)
    scroll.ts            ScrollTrigger binding on native scroll (LAZY, imports ScrollTrigger)
    transitionDriver.ts  technical transition driver for the Scene Director (LAZY)
  interactions/
    input.ts             InputOwnership: one owning pointer/key per interaction (pure)
    interruptions.ts     "zt:modal-open" DOM event contract (pure, tiny; used by ModalDialog)
    hold/holdMachine.ts  shared hold state machine, three policies (pure)
    hold/holdController.ts  DOM binding: Pointer Events, capture, keyboard, blur, visibility
    hold/useHold.ts      React binding (state changes only, never per frame)
  composition/
    compositionMath.ts   projection, silhouette radius, pose from progress (pure)
    hybridComposition.ts Hybrid Composition controller: masks, back layer, modes (DOM)
  rendering/renderBridge.ts  the only link between motion code and the renderer (no GSAP, no three)
  diagnostics/motionChannels.ts, scenes/DiagnosticMotionScene.tsx, scenes/DiagnosticCompositionScene.tsx  (diagnostics only)
features/motion-lab/     diagnostics-only labs A–E (route /__motion-lab/:lab)
```

Changed accepted modules (small, reviewed): `SceneDirector.ts` (optional transition driver: `transitioning` status, `transition` in the snapshot, out/in phases bound to the request token), `RendererRuntime.tsx` (registers/clears the render bridge), `ModalDialog.tsx` (announces modal opening), `shell.css` (canvas positioned so background typography can sit behind it), `router.tsx` (diagnostics-only motion lab route).

## 2. Responsibilities

| Module | Owns | Never does |
|---|---|---|
| ProgressValue | one value in [0, 1], direction, subscribers | timing, rendering |
| MotionScope | the timelines of one owner, their cleanup, guarded callbacks, property claims | global GSAP kills, document-wide selectors |
| MotionScheduler | the shared clock subscription and render requests | its own requestAnimationFrame loop |
| Scene Director | which scene is active; transition phases bound to request tokens | animate anything itself |
| HoldMachine | hold state, progress, input ownership, events | DOM, time sources |
| Hybrid Composition | the pose → masks/back layer/3D consumer mapping and its modes | create canvases or renderers |

## 3. Public contracts (summary)

- `ProgressValue`: `value`, `direction`, `set/seek(v)` (NaN rejected, out-of-range clamped), `reset()`, `suspend()/resume()`, `subscribe(fn, {immediate})`, `dispose()`.
- `MotionScope(owner, {root})`: `drive(progress, {to, from, duration, ease, paused, renders3D, retain})` → `MotionHandle` (`play/pause/resume/reverse/seek/progress/kill`, `done: Promise<"completed"|"reversed"|"killed">`), `add(fn)`, `guard(fn)`, `claim(target, property, priority, onPreempt)`, `requestRender()`, `kill()`, `revert()`, `dispose({revert})`.
- `bindScrollProgress(scope, {trigger, progress, start, end, pin, scrub, reducedMotion, renders3D, onDirection})`.
- `SceneTransitionDriver.run({phase, fromId, toId, token, signal})` (director-side contract), `createTechnicalTransitionDriver(...)`.
- `HoldMachine(mode)`: `press/release(source)`, `cancel(reason)`, `tick(ms)`, `reset()`, `showCompletedWithoutHold()/endAlternative()`, `setReducedMotion`, `setDisabled`, `dispose`, `progress`, `state`, `onStateChange`.
- `attachHybridComposition({...})` → `setMode("hybrid"|"dom-only"|"reduced-motion")`, `recompute()`, `lastPose()`, `dispose()`.
- `MotionEvents`: `motion-started/-interrupted/-completed`, `hold-started/-milestone/-completed/-restore-started/-restored/-interrupted`, `transition-started/-cancelled/-committed`, each with `owner`, `sequence`, `detail`, `value`; bounded log (400).

## 4. Scene Director integration

Scenes create their own `MotionScope` in `prepare()` and register `scope.dispose()` on their `ResourceScope`, so a scene's timelines die exactly when the director disposes the scene (exit, cancellation, failure, context loss, shutdown). The diagnostic motion scene does this (entry + ambient timelines). Transitions are installed with `director.setTransitionDriver()` through the render bridge and receive the director's request token and AbortSignal.

## 5. Lazy boundaries and production isolation

GSAP, ScrollTrigger, MotionScope, the scheduler wiring, hold controllers, composition code and all labs are imported **only** by the diagnostics-only motion lab and diagnostic scenes. No public module imports them, so the normal production build contains **no GSAP code at all** (verified: `packagesInAnyChunk` of the production build lists no `gsap`). Pure, tiny pieces used by production code: `renderBridge.ts` (renderer chunk) and `interruptions.ts` (ModalDialog, initial bundle, a few dozen bytes). Future production features import motion modules behind their own lazy boundary.

## 6. Rejected alternatives

| Alternative | Why rejected |
|---|---|
| Drive GSAP from R3F's `useFrame` | the demand renderer is idle exactly when a motion must start (deadlock); DOM motion would require a canvas |
| Disable GSAP's ticker (`gsap.ticker.remove(gsap.updateRoot)`) and tick manually | a second, hand-made loop; breaks GSAP's lag smoothing and auto-sleep |
| A custom rAF scheduler for everything | duplicates GSAP's ticker; two clocks |
| Per-scene rAF loops | uncontrolled competing loops |
| Keep R3F in `always` while motion runs | wakes the GPU for DOM-only motion; leaves a loop running after motion |
| Zustand / React state for progress | React renders per frame |
| A heavy compositor / render targets for composition | unnecessary: CSS masks driven by the exact projected silhouette achieve the interleaving with one canvas |
