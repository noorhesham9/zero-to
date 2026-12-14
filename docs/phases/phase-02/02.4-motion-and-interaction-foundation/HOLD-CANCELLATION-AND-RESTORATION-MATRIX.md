# Phase 02.4 — Hold Cancellation and Restoration Matrix

U = unit test (`hold-machine.test.ts`, deterministic clock, all three modes unless noted). B = browser test (`hold.spec.js` desktop, `mobile.spec.js` touch, `strict-mode.spec.js`, `stress.spec.js`). "Restore" = state `restoring` → `idle`, ownership cleared.

| Event | Create | Decode | Transform | Verification |
|---|---|---|---|---|
| Release before completion | restore from current | restore | restore | U, B (mouse, all modes) |
| Release after completion | **keep completed** | restore | restore | U, B (real 1.6 s) |
| Pointer cancel | restore (unfinished) | restore | restore | U, B (touchcancel on transform) |
| Lost pointer capture | restore | restore | restore | U, B (`releasePointerCapture`, decode) |
| Release outside control | normal release | normal release | normal release | B (mouse up far outside, decode) |
| Keyboard release | release | release | release | B (Space/Enter) |
| Repeated keydown | no duplicate start | no duplicate start | no duplicate start | U, B (synthetic auto-repeat ×5, one `hold-started`) |
| Window blur | restore unfinished; completed kept | restore | restore | U, B (decode + completed create) |
| Hidden document | no completion; completed kept | restore | restore | U (step clamp), B (synthetic visibility); hardware tab switch verified for the renderer only |
| Route change | cancel + dispose | cancel + dispose | cancel + dispose | U (`navigation`/`unmount`), B (navigation at completion: controls disposed, frame subscribers 0) |
| Scene replacement | restore unfinished; completed kept | restore | restore | U, B (decode → `scene-replaced`) |
| Opening modal / menu | restore unfinished | restore | restore | U, B (`dialog-opened` pointer hold, `focus-lost` keyboard hold) |
| Rapid press/release | no overlap | no overlap | no overlap | U (20 cycles), B (20 mouse cycles, 0 completions, 0 frame subscribers) |
| Re-press during restoration | resume from current | resume from current | resume from current | U, B (decode, exact progress) |
| Multiple pointers | first owns | first owns | first owns | U, B (second finger rejected, its lift ignored) |
| Touch interruption | resolve safely | resolve safely | resolve safely | B (touchcancel) |
| Component unmount | dispose, callbacks off | same | same | U (dispose silences ticks/cancel), B (navigation) |
| WebGL context loss | restore unfinished; completed kept | restore | restore | U, B (during charging and during restoration; no auto-resume after restore) |
| Reduced-motion change | cancel (immediate restore) | same | same | U, B (`reduced-motion-changed`) |
| Disabled control during hold | cancel; presses rejected | same | same | U, B (decode → `disabled`) |

## Additional edge cases

| Case | Result | Verification |
|---|---|---|
| Release just before the boundary (1584 ms) | not completed, restores | U |
| Release exactly at the boundary (1600 ms tick) | completed in that tick (create keeps, others restore on release) | U |
| Release just after (1700 ms) | completed | U |
| Re-press during partial restoration | resumes at the restoring progress | U, B |
| Navigation at completion | cancelled, disposed | B |
| Context loss during charging / during restoration | resolves to idle, no auto-resume | B |
| Late callback from an obsolete hold | disposed machine ignores tick/cancel; controller detached | U |
| Simultaneous pointer and keyboard | keyboard rejected, its release ignored | U, B |
| StrictMode mount/cleanup | one machine effective, one completion | B (dev server) |
| Repeated mount/unmount | 30 scene replacements + 60 holds + 20 re-press cycles: counters back to reference | B (stress) |

No case leaves a temporary reveal stuck active; no case restores a valid completed create on ordinary release.
