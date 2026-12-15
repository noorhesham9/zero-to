# Phase 02.6 — Phase 03 Complex Geometry Silhouette Brief

A mandatory future prototype, described here only. **Nothing in this brief is implemented, and no technique is approved.**

## 1. Why it is needed

Hybrid Composition puts a 3D object between two copies of a headline: real text behind, and a decorative front copy whose visible area is limited to the object's silhouette. Today the silhouette is a **circle**, computed from the projected centre and radius of the subject and written to a CSS mask.

| Property of the current system | Consequence |
|---|---|
| One circle per subject | exact for a sphere; wrong for any other outline |
| No holes | a zero-shaped object has an opening through which the text behind must be visible; a circle cannot express it |
| Analytic projection of one radius | no support for separated fragments or exploded states |
| Updated with the authoritative progress on each rendered frame | correct today; a new technique must keep this property |

The approved Living Zero derives from an interlocking logo with openings, so the circular mask **cannot** serve the final hero.

## 2. Prototype objectives

| # | Objective | Proof required |
|---|---|---|
| S1 | Preserve the approved original Living Zero shape | owner-approved shape used, not a substitute |
| S2 | Support non-circular silhouettes, including holes | browser stills and video at several rotations |
| S3 | Real foreground and background interleaving of type and object | pixel checks inside the opening, on the object and outside |
| S4 | Keep the single shared Canvas, renderer and context | identity counters stay 1 / 1 / 1 |
| S5 | Stay synchronized with authoritative progress | same-frame comparison during fast, reversed and interrupted motion |
| S6 | Responsive positioning | 320, 390, 768, 1280 and 1920 px, portrait and landscape |
| S7 | Quality changes do not move or tear the silhouette | change the tier mid-motion at all four tiers |
| S8 | Keep semantic DOM text | one accessible headline, selectable, read once |
| S9 | Keep context-loss and reduced-motion fallbacks | readable headline without the object |
| S10 | Stay inside the frame budget | measured hardware frame times per tier; synchronous GPU readback in the frame loop is not acceptable |

**A sphere-only demonstration does not satisfy this gate.** The proof must use a complex, non-spherical shape.

## 3. Directions to investigate (not decisions)

| Direction | Possible advantage | Question to answer |
|---|---|---|
| Analytic shape projection | cheap, exact for simple parametric forms | can it describe the approved shape and its openings? |
| Vector or signed-distance mask | crisp edges, independent of resolution | how is it produced for arbitrary rotation? |
| Geometry-derived silhouette | follows the real mesh | cost per frame at High and Ultra |
| Selective render pass on the existing renderer | exact, handles holes and fragments | how does the result reach DOM compositing without a second context or a stall? |
| Justified hybrid | different techniques for rest and motion | is the switch invisible? |

Choose only after the Living Zero shape is approved, because its topology decides which directions are possible.

## 4. Where it connects

| Concern | Existing location |
|---|---|
| Composition layers and mask | `client/src/experience/composition/` |
| Authoritative progress and frame hook | `client/src/experience/motion/` and the shared frame loop |
| Regression tests to extend | `client/tests/e2e/motion/` composition suites and `client/tests/e2e/assets/` |

The circular mask stays available for sphere-like subjects, and its tests must keep passing.

## 5. Exit condition

The owner reviews the browser evidence for S1 to S10 and chooses the technique. Until then, no production composition may depend on a complex silhouette.
