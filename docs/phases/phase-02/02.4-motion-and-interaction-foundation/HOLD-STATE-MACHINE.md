# Phase 02.4 — Hold State Machine

Source: `interactions/hold/holdMachine.ts` (pure TypeScript). Tests: `hold-machine.test.ts` (75 tests incl. parameterized cases), browser `hold.spec.js`, `mobile.spec.js`, `strict-mode.spec.js`, `stress.spec.js`.

## 1. One machine, three policies

| Policy field | create | decode | transform |
|---|---|---|---|
| completion | **persistent** | temporary | temporary |
| chargeMs | 1600 | 1600 | 1600 (**provisional**, final in Phase 07) |
| restoreFullMs | 550 | 550 | 550 |
| milestones | 400 / 800 / 1200 ms (+ completion at 1600) | same | same |
| maxStepMs | 100 | 100 | 100 |

Timing is configuration (`HOLD_POLICIES`, overridable per machine); no constants are duplicated in components. The diagnostics lab accepts `?holdMs=` only to shorten stress tests.

## 2. States

| State | Meaning |
|---|---|
| `idle` | progress 0, no owner |
| `charging` | pressed, progress rising |
| `completed` | **create only**: committed, persists after release |
| `active` | **decode/transform only**: complete while still held (or opened by the accessible alternative) |
| `restoring` | progress falling to 0 |
| `interrupted` | transient: entered on cancellation, reported (`hold-interrupted`), then restoring |
| `disposed` | final |

```
idle ──press──▶ charging ──tick reaches 1──▶ completed (create)      ──reset()──▶ restoring
  ▲                │  ╲                    ╲▶ active (decode/transform) ──release/cancel──▶ restoring
  │                │   ╲──release──▶ restoring ◀──cancel── (via interrupted)
  └── restored ◀───┴────────────── restoring ──press (resume from current progress)──▶ charging
```

## 3. Progress and restoration

- Progress (`ProgressValue`) is the only value visual consumers read (ring, result panel, 3D ring).
- Charging: `progress = elapsed / chargeMs`; a press resumes from the current progress (`elapsed = progress × chargeMs`), never from zero.
- **Restoration runs at constant speed from the current progress: duration = restoreFullMs × progress** (550 ms from full, 275 ms from 0.5; full-distance target 550 ms within the 400–650 ms range).
- Reduced motion: restoration is immediate (no animated reversal); charging still takes its time (it is input, not decoration).

## 4. Deterministic event-ordering rules

1. Time advances only in `tick(dtMs)`; inputs (`press`, `release`, `cancel`) are applied in call order between ticks.
2. Completion happens only inside a tick, when accumulated charge ≥ chargeMs. A release processed before that tick is a release of an unfinished hold, even at 99 %.
3. Each tick is clamped to `maxStepMs` (100 ms): a long gap (background tab, debugger) cannot complete a hold in one step; additionally hiding the document cancels unfinished holds.
4. One completion event per arrival at full progress; a completed create ignores further presses (no second completion, also not via keyboard repeat).
5. Owner-only release; cancellation always clears ownership.

## 5. Clock in the browser

`holdController` subscribes to the shared motion clock (`MotionScheduler.subscribeFrame`) only while the machine is charging or restoring; the subscription ends when it is idle, completed or active. Rapid presses never create competing clocks (frame subscribers return to 0, verified). The subscription is stored safely even if the ticker ticks synchronously while waking (defect found and fixed in this phase).

## 6. Events

`hold-started` (value = progress at press), `hold-milestone` (400/800/1200 ms), `hold-completed` (`<mode>: persistent|temporary`), `hold-restore-started`, `hold-restored`, `hold-interrupted` (reason). Owner = the control (`lab:hold-create`, …). Ready for future audio/HUD; no sound is played.

## 7. Lifecycle

`dispose()` is final: listeners cleared, progress disposed, later calls ignored. `useHold` cancels (`unmount`) and disposes on unmount; StrictMode's double effect creates and disposes a machine cleanly (one completion only, verified on the dev server). **Reset policy for create:** a completed create stays committed for the lifetime of its control/scene; it resets only through an explicit `reset()` (scene re-entry or the diagnostic reset button) or when its owner unmounts/disposes. Nothing persists across reloads (no storage).
