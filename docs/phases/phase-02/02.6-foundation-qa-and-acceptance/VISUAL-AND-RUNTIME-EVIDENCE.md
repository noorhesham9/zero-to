# Phase 02.6 — Visual and Runtime Evidence

**FOUNDATION TECHNICAL VALIDATION — NOT FINAL ZERO-TO V3 ART DIRECTION.** All images show diagnostic laboratories.

Files without a path are in `evidence/`. `<checkpoint>` is the final external checkpoint, `C:\workspace\zero-to-backups\phase-02.6-final\<time>\`.

## 1. Required evidence

| # | Required | Evidence | Shows |
|---|---|---|---|
| 1 | Clean install | CLEAN-INSTALL-AND-REPRODUCIBILITY.md | `npm ci` exit 0, identical builds |
| 2 | Hardware renderer identity | `hardware-gpu-smoke.json` | NVIDIA GTX 1650 SUPER, Direct3D 11 |
| 3 | Real automatic downgrade | `02.6-hardware-gate-a-recovery.json` | High → Balanced under a measured load |
| 4 | Real automatic upgrade | same file | Balanced → High → Ultra, both trials confirmed |
| 5 | Sampling of active demand motion | `02.6-hardware-gate-b.json` | 240 of 240 display frames rendered; slow load detected |
| 6 | Idle without false downgrade | soak JSON files (`idleFramesIn5s: 0`); `sampling.spec.js` | no frame, no tier change |
| 7 | Quality change during a transition | `j-normal-05-quality-during-motion.jpg`; `02.6-journey-normal.json` | progress never went back |
| 8 | Cancelled transition during a quality change | `j-normal-11-latest-destination.jpg`; `transition-quality.spec.js` | only the latest destination remains |
| 9 | Hold investigation | HOLD-STABILITY-ROOT-CAUSE-AND-CORRECTION.md | product and test causes separated |
| 10 | All three holds | `j-normal-07-create-persists.jpg`; `stress-holds-composition.json` | 30 completions per hold |
| 11 | Hybrid Composition across tiers | `j-normal-17-hybrid-composition.jpg`, `a6b-…jpg`, `a6c-…jpg`; stress JSON | the sphere passes behind and in front of text; 50 tier changes |
| 12 | Context-loss fallback | `j-normal-19-context-loss-readable.jpg` | readable page |
| 13 | Context restoration | `j-normal-20-restored.jpg`; `hardware-composition-smoke.json` | same canvas, renderer and context object |
| 14 | Context warning | WEBGL-CONTEXT-RESTORATION-WARNING-INVESTIGATION.md | cause and correction |
| 15 | Resource soak | `soak-hardware-60min.json`, `soak-software-30min.json`, `soak-hardware-30min-no-recording.json` | LONG-SESSION-CPU-GPU-RESOURCE-SOAK.md |
| 16 | Chromium | AUTOMATED-REGRESSION-AND-STABILITY-REPORT.md | full suite |
| 17 | Firefox | `<checkpoint>\evidence\firefox\` | 18 checks, 5 images |
| 18 | WebKit, Safari | none | **NOT VERIFIED**: not available |
| 19 | Responsive | `responsive-320-text-200.png`; `a11y.json` (`reflow`) | 168 checks, no overflow |
| 20 | Accessibility | `a11y.json` | axe, keyboard and latency results |
| 21 | Lighthouse | `lighthouse-summary.json` | 36 runs |
| 22 | Asset network requests | journey JSON files | loads, shared requests, reuse without download |
| 23 | Public routes | `home`, `routing`, `shell`, `contact` specs | part of each full run |

Also kept: `hardware-assets.json`, `26a-hardware-assets.jpg`, `26b-hardware-hdr.jpg` (real GPU asset rendering), `leftover-geometries.txt` and `memory-mix-no-recording.txt` (memory checks).

## 2. Integrated recordings

Two videos of the whole journey: loading, scene activation, motion, quality changes, transition, holds, Hybrid Composition, context loss, readable fallback, restoration and idle. Runtime identity and resource numbers for the same steps are in the two journey JSON files.

| Recording in `<checkpoint>\evidence\video\` | Network | Size |
|---|---|---|
| `assets-journey-integrated-journey-ordinary-network-rendering-evidence.webm` | ordinary | 3.6 MB |
| `assets-journey-integrated--93df2-rk-EMULATED-400-KB-s-80-ms--rendering-evidence.webm` | emulated 400 KB/s, 80 ms | 3.9 MB |

They are not in Git because of their size.

## 3. Limits

- Images and videos from the software renderer prove behaviour, not performance.
- One evidence field contains the user-agent text of a test preset (Chrome 160). The hardware browser is Chrome 159, as read from the browser itself.
