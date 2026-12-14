# Phase 02.4 — Hardware GPU Smoke Test

**Result: VERIFIED on one hardware configuration (desktop, Windows).** This is a smoke test of the accepted rendering foundation with diagnostic geometry. It is not evidence of cinematic, mobile or real-device performance.

## 1. Environment (observed, not assumed)

| Item | Observed |
|---|---|
| Browser | installed **Google Chrome 159.0.8154.58** (also present: Edge 159.0.4402.55, not used) |
| How launched | (a) Playwright `channel: "chrome"`, **headed**, temporary profile, Playwright's automation defaults minus three backgrounding flags; (b) for the tab-switch check, **unmodified Chrome** started directly (`--remote-debugging-port`, temporary profile, no Playwright, no GPU flags) |
| OS | Windows NT 10.0.26300 |
| `chrome://gpu` GPU0 | `VENDOR=0x10de, DEVICE=0x2187 [NVIDIA GeForce GTX 1650 SUPER], DRIVER_VERSION=32.0.16.1088 *ACTIVE*` |
| `chrome://gpu` GPU1 | Microsoft Basic Render Driver (inactive) |
| GL implementation | `(gl=egl-angle, angle=d3d11)`; Skia backend Graphite |
| WebGL (read by the app) | `WebGL 2.0 (OpenGL ES 3.0 Chromium)`, renderer `ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 SUPER (0x00002187) Direct3D11 vs_5_0 ps_5_0, D3D11)` |
| Viewport / DPR | 1280×720, DPR 1 (display refresh ≈ 75 Hz, from frame times) |

The test fails if the renderer string mentions SwiftShader, software, llvmpipe or Basic Render. Playwright's launch line contains `--enable-unsafe-swiftshader` (it only allows a software fallback); the GPU that was actually used is reported as the active NVIDIA device. No driver, global browser setting or security setting was changed.

## 2. Checks (actual results)

Script: `tests/e2e/hardware/hardware-gpu.smoke.js` (opt-in project `hardware-gpu-chrome`, `ZT_HARDWARE_GPU=1`) and `tests/e2e/hardware/tab-switch-check.mjs`. Evidence: `evidence/hardware-gpu-smoke.json`, `evidence/hardware-tab-switch-run{1,2,3}.json`, `evidence/01-hardware-gpu-scene-a.jpg`, `evidence/02-hardware-gpu-scene-b-after-restore.jpg`.

| Check | Result |
|---|---|
| Diagnostic Scene A renders | framebuffer centre orange; canvas #1 / renderer #1 / context #1 |
| Diagnostic Scene B renders | framebuffer centre violet |
| Actual drawing / persistence | same canvas and WebGL context (JS markers) through navigation, cancellation and context loss; `rendererCreations` 1 |
| Renderer initialization | 221 ms (first run), 107 ms (second run) |
| Continuous rendering (B) | rAF frame times over 2 s: 150 samples, p50 13.3 ms, p95 13.4 ms, max 13.5 ms (evidence file; 13.6 ms in an earlier run); renderer 76–77 frames/s |
| Demand rendering (A) | 0 frames in 1 s when static |
| Camera resizing | 390×844 window → 375×844 client (classic 15 px scrollbar in headed Windows Chrome), buffer 375×844, aspect 0.4443; 1440×900 → 1425×900, aspect 1.5833 |
| Scene replacement and cancellation | a gated preparation of C cancelled by B: B active, owned resources 7, late result discarded |
| Context loss | real `WEBGL_lose_context` loss and restore: same canvas, same context object, renderer #1, latest scene active |
| **Tab switch — unmodified Chrome** | 3 of 3 runs: lab tab in front 75–76 frames/s (`visible`, loop `always`) → second tab in front: `hidden`, loop `never`, **0 frames/s** → lab tab again: `visible`, `always`, 75–76 frames/s |

## 3. Limitation found while testing

Under Playwright, a background tab kept reporting `visibilityState: "visible"`, also with focus emulation switched off and the window minimized through the DevTools protocol, and also after removing Playwright's backgrounding flags. Visibility therefore cannot be tested through Playwright here; the real tab switch was verified in an unmodified Chrome instead (above). The headless suites keep their synthetic-visibility tests, labelled as synthetic.

## 4. Not verified

Other GPUs and drivers, integrated/mobile GPUs, laptops on battery, macOS/iOS/Android, Safari and Firefox, high-DPR displays, GPU memory in bytes, long sessions, and cinematic content. Motion (GSAP) runs were measured in headless Chromium (SwiftShader), not on this GPU.

## 5. Reproducing it locally (owner)

```
cd client
$env:ZT_HARDWARE_GPU = "1"; npx playwright test --project=hardware-gpu-chrome
# tab switch (diagnostics build served on 127.0.0.1:4318, e.g. npx vite build --mode diagnostics --outDir dist-diagnostics; npx vite preview --mode diagnostics --outDir dist-diagnostics --port 4318):
node tests/e2e/hardware/tab-switch-check.mjs "C:/Program Files/Google/Chrome/Application/chrome.exe" tab-switch.json
```
Both open visible Chrome windows with temporary profiles.
