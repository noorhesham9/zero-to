# Phase 02.6 — Hybrid Composition and Visual Fallback Regression

**Result: PASS for circular silhouettes.** Suites: `composition.spec.js`, `fallback.spec.js`, `integration.spec.js`, `hardware-composition.smoke.js`.

## 1. Interleaving, measured in pixels on the hardware GPU

Sample areas of 5184 pixels where the object crosses the headline:

| Area | Text pixels (white) | Object pixels (blue) |
|---|---|---|
| Object behind the front copy | 1754 | 3397 |
| Object in front of the rear copy | 0 | 5168 |

The mask stays aligned at Ultra, High and Balanced, through resizing, forward and reverse motion, and 50 tier changes. Lite shows the readable DOM composition.

## 2. Fallback

| Check | Result |
|---|---|
| White frames recorded during a real context loss | none (maximum white share 0 in the sampled empty area) |
| Headline contrast during the loss | 18.08:1 |
| Label and focus ring | 16.91:1 |
| WebGL unavailable, restoration pending, restoration refused | readable DOM in each case |
| Restoration | hybrid composition returns on the same canvas |

## 3. Accessibility

One accessible headline exists. The front copy is decorative and excluded from the accessibility tree. Nothing essential depends on WebGL.

## 4. Limit

The mask is a circle. A shape with another outline or an opening needs PHASE-03-COMPLEX-GEOMETRY-SILHOUETTE-BRIEF.md. Contrast over final cinematic scenes is not verified, because those scenes do not exist.
