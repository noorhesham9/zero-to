# Phase 02.4 — Motion Ownership and Conflict Policy

Source: `experience/motion/ownership.ts`. Tests: `motion-foundation.test.ts` (ownership), browser `transitions.spec.js` (ownership lab).

## 1. Model

A motion source must **claim** `(target object, property)` before writing it. Claims carry an owner id and a priority:

| Priority | Value | Sources |
|---|---|---|
| SAFETY | 100 | context-loss / fallback handling |
| SCENE_EXIT | 80 | route exit, scene cancellation |
| INTERRUPTION | 70 | modal or menu, within the affected interaction |
| TRANSITION | 60 | technical transitions |
| HOLD | 50 | an explicit hold on its owned properties |
| SCROLL | 30 | scroll-driven scene motion |
| AMBIENT | 10 | pointer response, ambient decoration |

Rules: a free property is granted; the same owner re-claims freely; a higher priority **preempts** the holder (its `onPreempt` runs, it must stop writing at once); equal or lower priority is **denied**; `transfer(claim, owner, priority)` hands a property over (e.g. scene camera → transition); `release()` / `releaseOwner()` free claims; scopes release their claims on dispose. Different properties of the same target and different targets are independent: there is no global lock.

Lifecycle interruptions that are not property writes (modal opening, context loss, navigation) reach interactions directly through their controllers (`cancel(reason)`), so they work even for properties nobody claimed.

## 2. Mandatory scenarios

| Scenario | Result | Evidence |
|---|---|---|
| Hold interrupts an ambient animation | ambient claim preempted, its GSAP timeline killed (`ambientKilled` true), owner becomes the hold | browser ownership lab; unit |
| Scroll changes while Hold owns selected properties | scroll denied on `rotation`, granted on `position` | browser + unit |
| Navigation interrupts Hold | hold cancelled (`navigation`/unmount), controls disposed, frame subscribers 0 | hold.spec "navigation during a hold" |
| Opening a menu/modal cancels the relevant Hold | `dialog-opened` (pointer hold), `focus-lost` (keyboard hold, focus moves into the dialog first) | hold.spec |
| New transition interrupts an older one | older out phase aborted, `transition-cancelled`, obsolete scene never active | transitions.spec |
| Scene disposal cancels scene-owned timelines | scope `scene:diagnostic/motion` disappears, renderer idle afterwards | transitions.spec ownership |
| Late callbacks cannot affect the new scene | MotionScope guards; no frames rendered for the old scene after replacement | unit + browser |
| Unrelated DOM controls keep working | navigation links usable during a hold; focusing away interrupts only that hold | ownership lab |
| Interruption above Hold, scene exit above everything below it | `menu` (70) preempts `hold` (50); `exit` (80) preempts `menu` | unit |

## 3. Restoration

Ownership decides **who may write**; restoration is the owner's job: holds restore from current progress (HOLD-STATE-MACHINE.md), transitions continue from the current transition progress, a killed ambient motion keeps its value until a new owner writes or the ambient owner restarts (`startAmbient`, which re-claims and continues from the current value).
