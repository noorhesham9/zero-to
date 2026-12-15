# Phase 02.6 — Motion, Interaction and Scroll Regression

**Result: PASS.** Suites: `client/tests/e2e/motion/`, unit tests `hold-machine`, `motion-foundation`, `motion-gsap-and-composition`.

| Area | Verified | Result |
|---|---|---|
| Clock | GSAP is the only motion clock; DOM and 3D read one normalized progress | PASS |
| Control | play, pause, resume, reverse, seek, cancel; progress kept across quality changes | PASS |
| Rendering rate | every display frame with motion is rendered (corrected, C4) | PASS |
| Ownership | a hold preempts ambient motion; scroll is denied only on the owned property; a modal interrupts | PASS |
| Native scroll | wheel, touch, scrollbar jumps, resize, anchors, Back and Forward; no scroll hijack | PASS |
| Pinning | one trigger and one spacer; removed on leaving the route; 20 cycles leave no listener | PASS |
| Reduced motion | no pin, final state shown, content reached by ordinary scrolling | PASS |

## The three holds stay different

| | Create | Decode | Transform |
|---|---|---|---|
| Release after completion | **persists** | restores | restores |
| Early release | reverses from the current progress | same | same |
| Keyboard, mouse, emulated touch | PASS | PASS | PASS |
| Alternative without pressing | "Complete without holding" | "Show decoded state" | provided |
| Interrupted by blur, hidden page, modal, navigation, context loss, lost capture | resolves safely | resolves safely | resolves safely |
| Stress | 30 of 30 | 30 of 30 | 30 of 30 |

Hold stability: HOLD-STABILITY-ROOT-CAUSE-AND-CORRECTION.md.

**Not verified:** physical touch hardware.
