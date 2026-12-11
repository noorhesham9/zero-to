# Phase 02.2 — Layer and Stacking Contract

## 1. Layers (back to front)

| # | Layer | Element | Positioning / z-index token | Pointer events | Responsibility |
|---|---|---|---|---|---|
| 0 | Base background | `body`, `.app` | — | n/a | page colour of the origin theme |
| 1 | Scene host (empty) | `#scene-host.layer--scene` | `position: fixed; inset: 0`; `--z-scene: 0` | **none** | future shared Canvas mount (Phase 02.3); `aria-hidden="true"`, no children |
| 2 | Semantic DOM content | `main#main.layer--content`, `footer` | `position: relative`; `--z-content: 1` | normal | all readable content, links, forms; independent of any renderer |
| 3 | Reserved: scene overlay | — | `--z-scene-overlay: 10` | — | reserved for future scene captions/HUD; unused |
| 4 | Navigation | `header.site-header` | `position: sticky; top: 0`; `--z-navigation: 20` | normal | logo, primary navigation, menu button |
| 5 | Menus / dialogs | `dialog#site-menu`, showreel `dialog` | native **top layer** via `showModal()` (`--z-menu: 30` documented for non-modal future use) | modal: background inert | mobile menu, showreel |
| 6 | Announcements | route announcer (visually hidden, `role=status`) | `--z-announcement: 40` (not visually rendered) | none | route-change announcement |
| 7 | Skip link | `a.skip-link` | `position: fixed`; `--z-skip-link: 50` | normal when focused | first focusable element |
| — | Diagnostics | — | `--z-diagnostics: 60` | — | reserved; unused |

The order is asserted by a unit test (`--z-scene < --z-content < --z-navigation < --z-menu`) and by e2e checks on computed styles.

## 2. Pointer-event boundaries

- The scene host never receives input (`pointer-events: none`). The e2e test checks that `document.elementFromPoint` at the viewport centre never resolves inside `#scene-host`, on `/`, `/work` and `/work/monstel`.
- A future Canvas must keep content interactive. Any scene interaction (such as the hold interactions) must be wired to explicit DOM controls in the content layer, never by turning on pointer events for the whole host.

## 3. Future Canvas host rules (Phase 02.3, not implemented)

1. Mount exactly one persistent Canvas inside `#scene-host`; never inside routes.
2. The semantic DOM must stay complete and usable when the Canvas is absent, failed or lost (WebGL failure → DOM fallback).
3. No content may exist only in the Canvas.
4. Honour `prefers-reduced-motion` and the motion tokens.
5. Do not change the z-order above without updating this contract.

Verified now: 0 `<canvas>` elements and 0 WebGL `getContext` calls on `/`, `/work` and `/work/monstel` (e2e instruments `HTMLCanvasElement.prototype.getContext`). The production bundle contains no three, R3F, Drei or GSAP code. The only `getContext` string in it is React Router's `router.getContext()` API, which is unrelated to canvas.

## 4. Modal and overlay behaviour

- Both dialogs use `HTMLDialogElement.showModal()`. This gives top-layer rendering above every z-index, an inert background, a native `::backdrop` (`rgb(8 9 13 / 0.88)`) and Escape to close.
- `ModalDialog` records the opener, locks document scroll (`html { overflow: hidden }`) while open, and on close restores scroll and returns focus to the opener.
- Children render only while open. The showreel `<video>` therefore does not exist until the dialog opens and is removed on close.
- The mobile menu also closes on any navigation and when the viewport crosses to ≥ 768 px.

## 5. Accessibility rules for layers

- Decorative layers are `aria-hidden` and non-interactive.
- Only one `main`, one `banner` and one `contentinfo` per route (e2e verified on 4 routes).
- Focus order follows DOM order: skip link → header → main → footer. Modals trap focus natively.

## 6. Deferred renderer responsibilities

Canvas creation, renderer configuration, device-pixel-ratio policy, frame loop, context-loss handling, scene registration and lifecycle (prepare, enter, update, exit, cancel, dispose), and performance tiers all belong to Phase 02.3 and later. Nothing here pre-empts those choices.
