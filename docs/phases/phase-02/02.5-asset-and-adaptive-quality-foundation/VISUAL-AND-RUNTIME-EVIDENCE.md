# Phase 02.5 — Visual and Runtime Evidence

**TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.** Every image shows diagnostic fixtures (a marker sphere, a cube, a four-colour KTX2 pattern, a tiny studio HDR) in the asset laboratories (`/__asset-lab/…`, diagnostics build only). None of it is creative material.

Capture: Playwright with `ZT_EVIDENCE_DIR`, headless Chromium (SwiftShader) at 1280×720, DPR 1, unless marked; Pixel 7 emulation (412×915 CSS, DPR 2.625) for `20b` and `mobile-pixel-ratio.json`; hardware shots (`26*`) in installed Google Chrome, headed, on the NVIDIA GTX 1650 SUPER. Selected files are copied into `evidence/` (JPEG screenshots, small JSON). The integrated recording and raw outputs are outside Git (paths below).

## 1. Screenshot inventory (`evidence/`)

| # | File | Demonstrates |
|---|---|---|
| 1–3 | `01-glb-gltf-ktx2-rendered.jpg` | GLB marker, glTF cube with external `.bin` and albedo, KTX2 pattern plane — all drawn by the shared renderer |
| 4 | `04-hdr-environment-applied.jpg` | studio HDR (PMREM) visibly lighting / reflecting on the metallic marker |
| 5 | `05-real-determinate-progress.jpg`, `05b-batch-loading-progress.jpg` | byte progress of a throttled transfer |
| 6 | `06-indeterminate-unknown-size.jpg` | indeterminate progress for a gzip-served (unknown size) file |
| 7 | `07-shared-request-deduplication.jpg` | one entry, two consumers, one request |
| 8 | `08-asset-cancellation-queue.jpg` | four throttled transfers still running just after a fifth, queued request was cancelled before it started (the counters are in the lab panel) |
| 9 | `09-reference-counting-cache.jpg` | held entries kept over budget (refs 1) |
| 10 | `10-resource-eviction.jpg` | LRU eviction to the budget |
| 11–14 | `11-quality-ultra.jpg`, `12-quality-high.jpg`, `13-quality-balanced.jpg`, `14-quality-lite.jpg` | the four tiers: drawing buffer, variant, requested vs effective |
| 15 | `quality-tiers.json`, `mobile-pixel-ratio.json` | actual drawing-buffer sizes per tier (desktop and DPR 2.625) |
| 16 | `16a-real-downgrade-to-lite.jpg`, `16b-cautious-recovery.jpg` | real-frame downgrade; synthetic (labelled) recovery |
| 17 | `17-quality-change-during-gsap.jpg`, `17b-reduced-motion-quality.jpg` | GSAP across tier changes; reduced motion |
| 18–20 | `18-quality-during-create.jpg`, `19-quality-during-decode.jpg`, `20-quality-during-transform.jpg`, `20b-mobile-integrated.jpg` | holds keep their semantics through tier changes; mobile emulation |
| 21 | `21-composition-quality-aligned.jpg`, `21b-composition-lite-dom.jpg` | Hybrid Composition aligned at a masked tier; Lite DOM composition |
| 22 | `22-save-data-lite.jpg` | Save-Data (emulated): Lite, environment deferred |
| 23 | `23-missing-asset-fallback.jpg` | missing dependency / corrupt files → fallbacks |
| 24 | `24-context-loss-assets-fallback.jpg` | readable DOM fallback during an actual context loss |
| 25 | `25-context-restored-assets.jpg` | restoration with the environment rebuilt |
| 26 | `26a-hardware-assets.jpg`, `26b-hardware-hdr.jpg`, `26c-hardware-composition-aligned.jpg`, `26d-hardware-context-loss.jpg`, `26e-hardware-restored.jpg` | hardware GPU (GTX 1650 SUPER): assets, HDR, composition, readable context-loss fallback, restoration |

JSON: `asset-loading.json`, `hdr-environment.json`, `progress-samples.json`, `cache-eviction.json`, `quality-tiers.json`, `quality-real-downgrade.json`, `quality-hysteresis-synthetic.json`, `quality-during-gsap.json`, `composition-quality.json`, `context-loss-assets.json`, `mobile-pixel-ratio.json`, `stress-assets.json`, `stress-holds-composition.json`, `recording-identities.json`, `hardware-assets.json`.

## 2. Integrated recording (mandatory)

`tests/e2e/assets/evidence.recording.js` — one continuous 1280×720 recording:
1. real loading of the fixture batch over a throttled network (progress visible);
2. the assets scene through Ultra → High → Balanced → Lite → High (continuous rendering, variants swapping);
3. the integrated lab: GSAP composition playing forward while the tier changes Ultra → Balanced, reverse, Lite (DOM composition) and back to High;
4. a Hold to Decode press surviving a tier change while charging, then restoring on release;
5. the composition seeked to 0.5 and left idle.

`recording-identities.json` records the canvas, renderer and context identifiers at every step (identical throughout).

Location (outside Git): see §4.

## 3. What the evidence proves, and what it does not

- Proves: real file formats load and render through the shared renderer; progress is measured; sharing, cancellation, caching and eviction behave as specified; tiers change the actual drawing buffer without a new renderer; motion, holds and composition survive tier changes; readable fallbacks hold during context loss.
- Does not prove: final art direction, production asset performance, real-device behaviour (only emulation and one desktop GPU), Safari / Firefox behaviour, or real Save-Data.

## 4. Raw evidence and recording paths (outside Git)

| Item | Path |
|---|---|
| Integrated recording (WebM, 1280×720, 4,344,982 B) | `C:\Users\noor eldeen\AppData\Local\Temp\claude\s\849934202491\scratchpad\p025\recording\phase-02.5-integrated-assets-quality.webm` — copied into the final external checkpoint under `evidence-raw\` (path recorded in the checkpoint manifest) |
| Full raw evidence capture (all screenshots and JSON of the final run) | scratch `p025\evidence\`, also copied to the final checkpoint `evidence-raw\` |
| Hardware raw output (including the Phase 02.4 / 02.4A hardware smoke screenshots re-taken in this run) | scratch `p025\hardware\`, also in the checkpoint |
| Test logs (baseline, repetitions, final runs, bundle analysis) | scratch `p025\baseline\` and `p025\final\`, also in the checkpoint |

The scratch folder is temporary; the external checkpoint is the durable copy.
