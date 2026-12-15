# Phase 02.4A — Owner acceptance record

| Field | Value |
|---|---|
| Phase | 02.4A — Targeted Visual Fallback Correction |
| Decision | **ACCEPTED WITH DOCUMENTED CONDITIONS** |
| Recorded | 2026-12-14, from the owner's Phase 02.5 authorization prompt |
| Accepted commits | `76b0230` (fix), `eb32f28` (tests), `07ffd84f7a6a89642500edc06ecbbdddac827e4b` (documentation) |
| Reports accepted | The five reports in this folder, unchanged |
| Remote `main` | `518bc6898e04b1297e01b6b9b53155fce294c52f`, unchanged; nothing was pushed |

## 1. What the owner accepted

| Item | Decision |
|---|---|
| Root cause (Chromium paints a lost WebGL canvas opaque white once it is repainted) and correction (canvas shown only while the scene is live; scene windows paint their theme otherwise) | Accepted |
| Context-loss visual fallback | Accepted |
| Hardware Hybrid Composition verification (GTX 1650 SUPER, ANGLE / Direct3D 11) | Accepted |
| Initial bundle baseline | Remains **93.56 kB** (the 93.69 kB measurement is not a new baseline) |

## 2. Conditions

- Complex-geometry silhouette prototype: mandatory in Phase 03.
- The current sphere-projection mask limitation stays documented.
- One possible white frame between a GPU loss and its event (not observed) stays a documented limitation.
- Lost-canvas paint behaviour verified in Chromium only; Safari, Firefox and real devices remain incomplete.
- Contrast of text over a *live* scene remains an art-direction responsibility.
- Final cinematic performance remains unverified.

## 3. Acceptance-checklist totals

**Historical checklist (unchanged):** recounted on 2026-12-14 from §6 of [`PHASE-02.4A-DELIVERY-AND-ACCEPTANCE-REPORT.md`](PHASE-02.4A-DELIVERY-AND-ACCEPTANCE-REPORT.md) (41 numbered rows): **PASS 39 · PARTIAL 1 · FAIL 0 · NOT VERIFIED 1 · TOTAL 41.** The file is not edited.

**Later evidence:** item 40 (pre-phase and final checkpoints) was counted PASS with its final-checkpoint part verified after the commit. Re-confirmed on 2026-12-14: `C:\workspace\zero-to-backups\phase-02.4A-final\20261214-152320\` — `sha256sum -c SHA256SUMS` all OK; `state/restore-verification.txt` shows an independent clone restored to `07ffd84…` with a tree identical to the repository. No status changes.

**Consolidated totals:** **PASS 39 · PARTIAL 1 · FAIL 0 · NOT VERIFIED 1 · TOTAL 41.**
