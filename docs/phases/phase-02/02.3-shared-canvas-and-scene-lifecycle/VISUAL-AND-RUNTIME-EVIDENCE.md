# Phase 02.3 — Visual and Runtime Evidence

**TECHNICAL RENDERING PROTOTYPES — NOT APPROVED V3 ART DIRECTION.** The cube, icosahedron, octahedron, ring, checker plane and sphere are diagnostic fixtures that exist only in the development server and the diagnostics build. They are not the Living Zero, not a Hero, not a campaign world and not a design proposal.

Capture: Playwright 1.66.0, Chromium 160.0.8195.19 headless, **SwiftShader software WebGL 2**, diagnostics build served by `vite preview` on 127.0.0.1:4318, Windows system fonts. JPEG quality 78. Every screenshot is real compositor output of the running application; none is a mock-up.

## 1. Screenshot inventory (`evidence/`)

| # | File | Viewport (CSS px, DPR) | What it shows | Requirement |
|---|---|---|---|---|
| 1 | `01-scene-a-behind-dom.jpg` | 1280×720, 1 | Scene A (orange cube, shared ring) rendered on the shared canvas behind the lab's DOM panels; header navigation above it | Scene A rendered; canvas visible beneath DOM; navigation above the scene |
| 2 | `02-scene-b-replacement.jpg` | 1280×720, 1 | Scene B after client-side replacement (violet icosahedron, lime declarative sphere, checker texture plane, same ring) | Scene B rendered |
| 3 | `03-opaque-section-covers-scene.jpg` | 1280×720, 1 | the opaque editorial section scrolled over the scene: Editorial White covers the canvas | Correct opaque layering |
| 5 | `05-mobile-scene.jpg` | 412×839, 2.625 (renderer capped at 2) | Scene A on Pixel 7 emulation with the mobile header and lab readout (identity #1/#1/#1, SwiftShader backend) | Mobile rendering |
| 5b | `05b-mobile-menu-above-scene.jpg` | 412×839, 2.625 | fullscreen mobile menu dialog above the scene | Navigation above the scene (mobile) |
| 6 | `06-modal-above-scene.jpg` | 1280×720, 1 | native modal test dialog above Scene B | Modal above the scene |
| 7 | `07-focus-visible-over-scene.jpg` | clipped 900×720 of 1280×720 | keyboard focus outline on a lab link over the scene | Focus visibility |
| 8 | `08-mobile-landscape-resized.jpg` | 839×412 (rotated Pixel 7) | canvas and camera resized for landscape | Responsive resizing |
| 9 | `09-dom-only-fallback-lab.jpg` | 1280×720, 1 | injected initialization failure: no canvas, renderer `failed`, page fully usable; "Retry renderer" still disabled while the failed renderer is being released | DOM-only fallback |
| 10 | `10-context-lost-dom-usable.jpg` | 1280×720, 1 | right after a real `WEBGL_lose_context` loss: scene gone, DOM usable | Context-loss fallback |
| 11 | `11-context-restored.jpg` | 1280×720, 1 | after restoration: the latest requested scene (B) on the same canvas and context | Successful restoration |
| 12 | `12-renderer-identity-diagnostics.jpg` | 1280×720, 1 | lab readout after A → B → C → A → /work → Back: canvas #1 · renderer #1 · context #1 · created 1 | Renderer identity across scene changes |
| 13 | `13-scene-cancellation-diagnostics.jpg` | 1280×720 full page | lifecycle event log after a gated preparation of C was cancelled by B (cancel, discard-late) and resource readout | Scene cancellation diagnostics |

(No image 4: "navigation above the scene" is shown in images 1, 5b and 6.)

## 2. Runtime evidence files (`evidence/*.json`)

| File | Content |
|---|---|
| `backend.json` | WebGL version and renderer string, init time, canvas size |
| `renderer-persistence.json` | identity table across 7 navigations (same canvas/context markers, ids 1/1/1, pixel colour per scene) |
| `cancellation-rapid-navigation.json` | full lifecycle event log of the rapid-navigation test |
| `context-loss-and-restore.json` | identity and controller state after real loss + restoration, event log |
| `gpu-resource-stress.json` | resource counts at every stage of 24 replacements + 10 cancellations, ledger totals |
| `frame-rates.json` | continuous 55 → 53 frames/s, static 0 |
| `viewport-resizing.json` | buffer size and camera aspect at 7 viewports |
| `injected-init-failure.json`, `webgl-disabled-browser.json` | controller state in the two failure environments |
| `activation-network-and-timings.json` | requests on first activation and on replacement; activation timings |

## 3. Recording (kept outside Git)

`scene-replacement-recording.webm` (1,683,783 B, 1280×720, Playwright video of A → B → C → A → /work → Back, then a cancelled preparation), SHA-256 `8a3094b7e2ca12fdbd73aadd4019fbe1c3743512477933fa2cdd43ac4717d6a4`. Stored in `client/reports/evidence-02.3/` (git-ignored) and copied into the final external checkpoint (`…\phase-02.3-final\<timestamp>\evidence-raw\`). It demonstrates technical persistence and scene changes; it is not cinematic animation.

## 4. What the evidence proves and does not prove

- **Genuinely rendered:** three.js geometry in a real WebGL 2 context (software), read back from the framebuffer and seen in compositor screenshots.
- **Layer screenshots prove:** the canvas composites behind transparent DOM, opaque sections cover it, navigation and dialogs stay above it, focus stays visible.
- **Fallback screenshots prove:** with the renderer failed, lost or absent, the DOM application is complete and usable.
- **Not proven:** visual quality on hardware GPUs, Safari, Firefox or real devices; final composition. On portrait mobile the diagnostic cube fills most of the width: responsive camera framing is not tuned (future Camera Engine / art direction).
- **Deferred artistic requirements:** Living Zero, materials (chrome, glass), lighting rig, environment, typography layered in and around 3D, transitions, Hold interactions, sound. All remain Phase 03+ work.
