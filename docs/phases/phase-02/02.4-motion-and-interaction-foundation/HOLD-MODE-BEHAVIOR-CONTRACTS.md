# Phase 02.4 — Hold Mode Behaviour Contracts

The three Phase 00 contracts (spec §6, locked) on one shared foundation. Diagnostic content only: no campaign information, no final Hero/service visuals.

## 1. Hold to Create — persistent completion

| Step | Contract | Verified |
|---|---|---|
| idle | original composition | state `idle`, result panel dim |
| press | immediate feedback and charging | `charging` at once; ring progress |
| milestones | ≈0.4 / 0.8 / 1.2 s, completion 1.6 s | events `400ms`, `800ms`, `1200ms` (browser, real timing) |
| early release | reverses from current progress | progress between .25 and .75 at release, then `idle`, 0 completions |
| completion | commits | `completed` after ~1.6 s |
| release after completion | **stays completed** | still `completed`, progress 1, owner cleared, after 0.8 s more |
| keyboard repeat / new press | no second completion | `completions` 1 |
| blur / hidden / modal / context loss / reduced-motion change after completion | committed state kept | unit |
| reset | explicit only | `reset()` / diagnostic button |

## 2. Hold to Decode — temporary reveal

| Step | Contract | Verified |
|---|---|---|
| complete while held | revealed state | `active`, result visible |
| keep holding | stays revealed | unit: 3 s extra, still `active` |
| release at any point | restoration starts immediately | `restoring` then `idle`, result hidden |
| re-press during restoration | continues from current progress | browser: resumed exactly at the progress where restoration was (`hold-started` value = that progress) |
| interruptions after completion | restore, never stuck | unit: blur, hidden, navigation, modal, context loss, scene replaced |
| release ≠ navigation | stays on the page | yes |
| reading path | independent | "Read the diagnostic layers" disclosure, no hold needed |

## 3. Hold to Transform — temporary transformation

Same temporary completion and restoration semantics as decode, with its own identity: events report `transform: temporary`, the owner is `lab:hold-transform`, the visual is "assembly" (diagnostic), its timing is marked **provisional** (Phase 07). Verified: completes while held, restores on release, touch interruption, simultaneous-input rejection, keyboard auto-repeat ignored.

## 4. The three modes are not identical (rejection-condition check)

| Condition | Result |
|---|---|
| Create restores after ordinary release following completion | **No** — stays `completed` |
| Decode remains revealed after release | **No** — restores to `idle` |
| Transform remains transformed after release | **No** — restores to `idle` |
| A user must hold to access essential content | **No** — accessible alternatives for all three; decode has an independent reading path |
| Hidden-tab time completes a hold | **No** — step clamp + cancel on hidden |

Screenshots: `08-create-completed-persists.jpg`, `09a-decode-completed-while-held.jpg`, `09b-decode-restored-after-release.jpg`, `10a-transform-completed-while-held.jpg`, `10b-transform-restored-create-still-completed.jpg` (create still completed while transform has restored), `07-create-early-release-restoring.jpg`, `11-repress-during-restoration.jpg`. Recording: `hold-modes.webm` (outside Git).
