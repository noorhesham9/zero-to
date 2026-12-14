# Phase 02.4 — Interaction and Input Foundation

Sources: `interactions/input.ts`, `interactions/hold/holdController.ts`, `interactions/hold/useHold.ts`, `interactions/interruptions.ts`.

## 1. Input model

Pointer Events for mouse, touch and pen (`pointerType` recorded), keyboard events for Space and Enter. Capabilities are never inferred from viewport width; hybrid devices simply produce whichever events they produce.

## 2. Ownership policy

- An interaction has at most one owning input: a pointer (by `pointerId`) or a key (by `KeyboardEvent.code`).
- The first input owns it; any other input is rejected while it is owned (second finger, keyboard during a pointer hold, pointer during a key hold).
- Only the owner can release; a stale release from another input is ignored.
- Auto-repeat keydown (`event.repeat`) is ignored; a repeat by the owner is a no-op.
- Cancellation (blur, hidden document, navigation, modal, context loss, scene replacement, disabling, unmount) clears ownership regardless of who owns it.

## 3. Pointer capture and release handling

| Event | Handling |
|---|---|
| `pointerdown` | primary button only for mice; press; `preventDefault()` on the control only; `setPointerCapture` |
| capture failure | counted; a window-level `pointerup` for the owning pointer is used instead |
| `pointerup` | release by the owning pointer (also when released outside the control: capture delivers it) |
| `pointercancel` | cancel if the pointer owns the hold |
| `lostpointercapture` | cancel only if that pointer still owns the hold (it also fires after every normal release) |
| touch interruption | touchcancel → `pointercancel`/`lostpointercapture` → cancel |
| `keydown`/`keyup` Space/Enter | press/release; `preventDefault` (no page scroll, no click) |
| control `blur` while a key holds | cancel (`focus-lost`) |
| window `blur`, `visibilitychange` hidden | cancel (`window-blur`, `hidden`) |
| `contextmenu` on the control | prevented; `click` on the control ignored (activation is the hold) |

Restrictions are scoped to the control: CSS `touch-action: none; user-select: none; -webkit-touch-callout: none` on `.hold-control` only. Page scrolling, zoom, text selection and context menus elsewhere are untouched.

## 4. Interruption contract

`ModalDialog` (production component) dispatches `zt:modal-open` when any modal opens (site menu, showreel, dialogs). Hold controls cancel on it (`dialog-opened`). With a keyboard hold the dialog's focus move cancels a moment earlier (`focus-lost`); both are correct interruptions.

## 5. Accessible alternatives

Every hold has an ordinary control that needs no continuous pressure: create — "Complete without holding" (commits); decode — "Show decoded state" (aria-pressed toggle) plus an independent "Read the diagnostic layers" disclosure; transform — "Show transformed state". Hold controls are native buttons with visible focus and a described state.

## 6. Verified (browser)

Mouse (press, early release, release outside, rapid presses), keyboard (Space/Enter holds, synthetic auto-repeat ignored — one `hold-started`), touch on Pixel 7 emulation via CDP touch events (create persists, decode restores, second finger rejected and its lift ignored, touchcancel resolves), lost capture (`releasePointerCapture` → `lost-capture`, owner cleared), simultaneous pointer + keyboard (keyboard rejected, its release ignored). Pen: same Pointer Events path, **not** separately tested (no pen emulation).
