# Phase 02.4 — ScrollTrigger and Native Scroll Foundation

Source: `experience/motion/scroll.ts` (`bindScrollProgress`). Lab B: `/__motion-lab/scroll`. Tests: `scroll.spec.js` (7), `mobile.spec.js` (touch), `strict-mode.spec.js`.

## 1. Design

- Native document scrolling only. No Lenis, no smooth-scroll, no scroll hijacking, no wheel/touch interception.
- ScrollTrigger (GSAP 3.15.1 plugin, registered once) measures the trigger element; a scrubbed GSAP timeline (`scrub: true`, or a number for catch-up smoothing) writes the section's authoritative `ProgressValue`; `onDirection` reports scroll direction.
- Options: `start` / `end` (default `top top` → `+=150%`), `pin`, `scrub`, `invalidateOnRefresh` (re-measured on resize), `reducedMotion`, `renders3D`.
- Ownership: the ScrollTrigger is created inside the owner's MotionScope (`gsap.context`), so `scope.dispose({ revert: true })` on route exit removes exactly that trigger, its pin spacer and its inline styles. No `ScrollTrigger.killAll()`.
- Reduced motion: no ScrollTrigger and no pin are created; the progress is set to its final readable state (1); all content is reached by ordinary scrolling.

## 2. Diagnostic pinned section (Lab B)

Ordinary content (≈ 90 vh) → one pinned section (`data-scene-presentation="window"`, shared canvas visible behind it) whose progress moves DOM typography and rotates the cube → ordinary content again (`#after-pin`), plus an in-page skip link to it. The homepage is not pinned.

## 3. Scenarios (actual)

| Scenario | Result |
|---|---|
| Forward scrolling (mouse wheel) | progress rises; section pinned at the top (offset ≤ 1 px); typography transform changes |
| Reverse scrolling | progress decreases; directions recorded `[1, -1]` |
| Fast scrolling | a 6,000 px synthesized fling lands on progress 1 |
| Scrollbar dragging | **substitute**: programmatic jumps to 25/75/50/0 % of the range give matching progress (headless Chromium has no draggable scrollbar) |
| Wheel | yes (above) |
| Touch scrolling | real touch drags (touchstart → touchmove → touchend, Pixel 7 emulation) drive the progress forward and back. CDP's touch-sourced `synthesizeScrollGesture` does not scroll at all in headless Chromium, also on the unchanged `/work` page, so it is not used |
| Resize during progress | trigger re-measured (end changes), progress stays within [0, 1], no horizontal overflow, still 1 trigger |
| Direct route entry | `/__motion-lab/scroll#after-pin` lands on the after-content |
| Back / Forward | leaving removes the trigger (0); Back re-creates exactly 1; Forward removes it again |
| Section-anchor navigation | skip link → progress 1, after-content in view |
| Route change during pinning | at mid-progress → `/work`: 0 ScrollTriggers, 0 pin spacers, html/body not `overflow: hidden`, pinned element gone, wheel scrolling works |
| Menu opening during the sequence (mobile) | fullscreen menu opens and closes; scroll position (after momentum settled) and progress unchanged; touch scrolling continues |
| Reduced motion | 0 triggers, 0 pin spacers, progress 1, after-content reachable |
| StrictMode (dev server) | exactly 1 trigger, 1 pin spacer, 1 `lab:scroll` scope |
| Stress: 20 forward/reverse cycles | still 1 trigger and 1 pin spacer; listener and timeline counts equal to the idle reference |

## 4. Scroll restoration

Route-level scroll restoration (Phase 02.2) is unchanged; pin spacers are removed before the next route renders, so restored positions are not distorted by a stale spacer.

## 5. Out of scope

Final Hero exit sequence, the eight cinematic transitions, master scroll orchestration.
