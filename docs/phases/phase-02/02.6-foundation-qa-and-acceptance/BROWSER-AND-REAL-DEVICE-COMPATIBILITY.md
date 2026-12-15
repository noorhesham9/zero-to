# Phase 02.6 — Browser and Real Device Compatibility

**Result: PARTIAL.** Every browser installed on this computer was tested. Apple browsers and physical phones were not available.

## 1. Matrix

| Environment | Type | Result |
|---|---|---|
| Chromium 160 (Playwright), headless | software rendering (SwiftShader) | full suite; AUTOMATED-REGRESSION-AND-STABILITY-REPORT.md |
| Chrome 159.0.8154.58 | real GPU, about 75 Hz display | 6 of 6 hardware tests; 60-minute soak |
| Edge 159.0.4402.55 | real GPU | desktop suites, see the regression report |
| Firefox 147.0.2 | installed version, own WebDriver BiDi script | 18 of 18 |
| Mobile viewport, touch, data saver, CPU slowdown | **emulation** in Chromium | PASS; not a substitute for phones |
| Playwright WebKit | not installed | NOT VERIFIED |
| Safari on macOS, iPhone, iPad | no device | NOT VERIFIED |
| Physical Android phone | none connected | NOT VERIFIED |

## 2. Firefox

The script covers routes, navigation, menu, showreel, contact form (one intercepted request, nothing sent), WebGL 2, KTX2 (transcoded to BC7), composition, holds and context loss. No external request and no console error occurred.

## 3. Edge

Edge uses the real graphics card, while the bundled Chromium uses a software renderer. Two loading tests had assumed the automatic limit for software renderers. They now choose the same tier explicitly when an installed browser runs them; the automatic limit is still required in the bundled Chromium. Edge also requests the page icon, which headless Chromium does not (test correction T19).

## 4. How to close the gaps

Firefox and WebKit builds of Playwright were not downloaded, because that needs the owner's permission:

```powershell
npx --prefix client playwright install firefox webkit
```

Playwright WebKit is **not** Safari. Approval for Apple devices needs a real iPhone and Mac: loading, touch holds, safe areas, context recovery after switching apps, and memory.
