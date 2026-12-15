# Phase 02.5 — Hold and Hybrid Composition Quality Verification

The three Hold behaviours stay distinct (AGENTS.md): **Create** persists after release, **Decode** and **Transform** are temporary and restore on release. A quality change must never complete, cancel or reset a valid hold.

## 1. Hold modes under quality changes (`tests/e2e/assets/integration.spec.js`, one test per mode, 4 s charge)

| Scenario | Create | Decode | Transform | Actual verification |
|---|---|---|---|---|
| Ultra while charging | stays `charging`, progress not reduced | same | same | per-mode test, poll + exact state |
| Lite (poster variant, DOM composition) while charging | stays `charging`; completes normally | same | same | `lastCancelReason` null |
| Balanced after completion | stays `completed` | stays `active` | stays `active` | exact state |
| Release after completion | stays `completed`, progress 1, result visible; a further High change keeps it | `restoring` | `restoring` | — |
| High during restoration | — | reaches `idle`, progress 0, result hidden | reaches `idle`, progress 0, result hidden | poll to idle |
| Completions counted | exactly 1 | exactly 1 | exactly 1 | lab counter |

Evidence: `evidence/18-quality-during-create.jpg`, `19-quality-during-decode.jpg`, `20-quality-during-transform.jpg`.

Stress (`stress.spec.js` "hold and composition stress"): 10 cycles per mode, each with two quality changes while charging, after a warm-up cycle per mode → exactly **10 completions per mode**; Create ends `completed` after release (then reset by the test), Decode and Transform restore to `idle`; hold progress listeners identical before and after.

Not re-tested in this phase (unchanged Phase 02.4 coverage, still passing in the full suite): blur, tab hiding, navigation and pointer-cancel during holds.

## 2. Hybrid Composition under quality changes

- The composition pose is computed in **CSS pixels** from the shared progress; the drawing-buffer resolution does not change it (identical pose x at Ultra, High and Balanced).
- At each masked tier the mask variables (`--hc-x`, `--hc-y`, `--hc-r` on the behind segment) match the rendered silhouette within **1.5 px**, and the renderer's framebuffer has alpha 255 at the silhouette centre and 0 just (6 px) outside — the overlap is real rendering, not a DOM imitation.
- **Lite** switches to the DOM composition: no mask (`mask-image: none`), the full headline readable (contrast checked by the Phase 02.4A helper).
- Back to High → hybrid again.
- Mobile emulation (Pixel 7): mask centre alpha 255 at progress 0.5; Lite readable; no horizontal overflow — `evidence/20b-mobile-integrated.jpg`.
- Stress: 20 composition quality changes cycling all tiers; mode always matches the tier (`dom-only` exactly at Lite); counters identical before / after.

Evidence: `evidence/21-composition-quality-aligned.jpg`, `21b-composition-lite-dom.jpg`, `composition-quality.json`.

## 3. Limitations

- The silhouette is the sphere-projection mask of Phase 02.4 (exact only for sphere-like shapes). The complex-geometry silhouette prototype remains mandatory in Phase 03.
- Live-scene text contrast over real cinematic imagery remains an art-direction responsibility.
